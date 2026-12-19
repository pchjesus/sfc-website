"""Studio People photo upload QA with the offline Supabase mock and synthetic canvas images only."""
from pathlib import Path
import base64
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


PICK = """async ({width, height, marker}) => {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d');
  context.fillStyle = '#4a6fa5'; context.fillRect(0, 0, width, height);
  context.fillStyle = '#e8eef5'; context.fillRect(width / 4, height / 4, width / 2, height / 2);
  const jpeg = new Uint8Array(await (await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.9))).arrayBuffer());
  const text = new TextEncoder().encode('Exif\\0\\0' + marker);
  const app1 = new Uint8Array(4 + text.length);
  app1.set([0xff, 0xe1, (text.length + 2) >> 8, (text.length + 2) & 255]); app1.set(text, 4);
  const bytes = new Uint8Array(jpeg.length + app1.length);
  bytes.set(jpeg.slice(0, 2)); bytes.set(app1, 2); bytes.set(jpeg.slice(2), 2 + app1.length);
  const transfer = new DataTransfer();
  transfer.items.add(new File([bytes], 'TEST ONLY 원본 사진.jpg', {type: 'image/jpeg'}));
  const input = document.getElementById('personPhoto');
  input.files = transfer.files;
  input.dispatchEvent(new Event('change', {bubbles: true}));
}"""

LAST_UPLOAD = """async marker => {
  const file = mock.uploadBlobs.at(-1);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const bitmap = await createImageBitmap(file);
  return {type: file.type, width: bitmap.width, height: bitmap.height,
          hasMarker: new TextDecoder('latin1').decode(bytes).includes(marker)};
}"""

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}"
marker = "TEST-ONLY-GPS-MARKER"
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        context.add_init_script(path=str(ROOT / "tests/fixtures/supabase-mock.js"))
        page = context.new_page()
        errors, prompts = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))

        def answer(dialog):
            prompts.append(dialog.message)
            dialog.accept()

        page.on("dialog", answer)
        page.goto(base + "/admin.html")
        expect(page.locator("#studioPanel")).to_be_visible()
        page.locator('[data-pane="people"]').click()
        busy = page.locator("#peopleForm")
        project = page.evaluate("window.SFC_CMS_CONFIG.url")
        public_prefix = project + "/storage/v1/object/public/sfc-media/"

        # Missing DB column: refuse before uploading, keep input, and allow saving without a photo.
        page.evaluate("mock.peoplePhotoColumn=false")
        page.locator("#personName").fill("TEST ONLY 가상 회장")
        page.evaluate(PICK, {"width": 1600, "height": 1000, "marker": marker})
        expect(page.locator("#personPhotoPreview img")).to_have_count(1)
        page.locator('#peopleForm button[type="submit"]').click()
        expect(busy).to_have_attribute("aria-busy", "false")
        expect(page.locator("#studioMessage")).to_contain_text("사진 칸이 아직 없어요")
        assert page.evaluate("mock.uploads.length") == 0, "no file may be uploaded when the column is missing"
        assert page.evaluate("mock.people.length") == 0
        expect(page.locator("#personName")).to_have_value("TEST ONLY 가상 회장")
        page.locator("#removePersonPhoto").click()
        page.locator('#peopleForm button[type="submit"]').click()
        expect(busy).to_have_attribute("aria-busy", "false")
        assert page.evaluate("mock.people.length") == 1
        assert "photo_url" not in page.evaluate("mock.people[0]"), "saves without a photo must not send photo_url"

        # Nonpublic profiles must not put files in the public bucket.
        page.locator("#newPerson").click()
        page.locator("#personName").fill("TEST ONLY private profile")
        page.locator("#personVisible").uncheck()
        page.evaluate(PICK, {"width": 600, "height": 800, "marker": marker})
        page.locator('#peopleForm button[type="submit"]').click()
        expect(page.locator("#studioMessage")).to_contain_text("비공개 인물에는 공개 사진")
        assert page.evaluate("mock.uploads.length") == 0
        page.locator("#removePersonPhoto").click()
        page.locator('#peopleForm button[type="submit"]').click()
        expect(busy).to_have_attribute("aria-busy", "false")

        # Column present: resized, re-encoded, uploaded under people/ and stored as an allowlisted public URL.
        page.evaluate("mock.peoplePhotoColumn=true;mock.people=[];mock.uploads=[];mock.uploadBlobs=[];mock.removed=[]")
        page.locator("#newPerson").click()
        page.locator("#personName").fill("TEST ONLY 가상 회장")
        page.evaluate(PICK, {"width": 2400, "height": 1600, "marker": marker})
        prompts.clear()
        page.locator('#peopleForm button[type="submit"]').click()
        expect(busy).to_have_attribute("aria-busy", "false")
        assert any("사진 공개 동의" in m for m in prompts), prompts
        upload = page.evaluate("mock.uploads[0]")
        assert upload["bucket"] == "sfc-media" and upload["path"].startswith("people/"), upload
        assert "원본" not in upload["path"], "original file names must not reach Storage"
        stored = page.evaluate(LAST_UPLOAD, marker)
        assert stored["type"] in ("image/webp", "image/jpeg"), stored
        assert max(stored["width"], stored["height"]) == 800 and not stored["hasMarker"], stored
        first_url = page.evaluate("mock.people[0].photo_url")
        assert first_url == public_prefix + upload["path"], first_url

        # The public page accepts exactly what Studio stored.
        public = context.new_page()
        pixel = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL/nwAAAABJRU5ErkJggg==")
        public.route(first_url, lambda r: r.fulfill(status=200, content_type="image/png", body=pixel))
        public.goto(base + "/index.html#people")
        public.evaluate("async rows=>{mock.peoplePhotoColumn=true;mock.people=rows;await SFC_PUBLIC.load();}",
                        page.evaluate("mock.people"))
        expect(public.locator("#roleList .sfc-protected-media")).to_have_count(1)
        public.wait_for_function("document.querySelector('#roleList .team-node-photo')?.complete")
        expect(public.locator("#roleList .sfc-protected-media")).to_have_count(1)
        public.close()

        # Replace: new file uploaded, row updated, previous file removed.
        page.locator("#peopleList button").filter(has_text="편집").first.click()
        expect(page.locator("#personPhotoPreview img")).to_have_attribute("src", first_url)
        page.evaluate(PICK, {"width": 500, "height": 900, "marker": marker})
        page.locator('#peopleForm button[type="submit"]').click()
        expect(busy).to_have_attribute("aria-busy", "false")
        second_url = page.evaluate("mock.people[0].photo_url")
        assert second_url != first_url and second_url.startswith(public_prefix + "people/")
        assert page.evaluate("mock.removed") == [first_url[len(public_prefix):]]
        assert max(page.evaluate(LAST_UPLOAD, marker)["height"], 0) == 800

        # Hide without removing is rejected; old file and row are untouched.
        page.locator("#peopleList button").filter(has_text="편집").first.click()
        page.locator("#personVisible").uncheck()
        page.locator('#peopleForm button[type="submit"]').click()
        expect(page.locator("#studioMessage")).to_contain_text("비공개 인물에는 공개 사진")
        assert page.evaluate("mock.people[0].visible") is True
        page.locator("#personVisible").check()

        # Remove: photo_url cleared and file deleted, so a consent withdrawal actually takes the file down.
        page.locator("#peopleList button").filter(has_text="편집").first.click()
        page.locator("#removePersonPhoto").click()
        expect(page.locator("#personPhotoPreview")).to_contain_text("사진 파일을 지웁니다")
        page.locator('#peopleForm button[type="submit"]').click()
        expect(busy).to_have_attribute("aria-busy", "false")
        assert page.evaluate("mock.people[0].photo_url") is None
        assert page.evaluate("mock.removed").count(second_url[len(public_prefix):]) == 1

        # Concurrent row change must not delete the old file. New unique file can be cleaned on confirmed zero-row CAS.
        page.locator("#peopleList button").filter(has_text="편집").first.click()
        page.evaluate(PICK, {"width": 900, "height": 900, "marker": marker})
        page.evaluate("mock.people[0].bio='TEST concurrent edit'")
        before_remove=page.evaluate("mock.removed.length")
        page.locator('#peopleForm button[type="submit"]').click()
        expect(busy).to_have_attribute("aria-busy", "false")
        expect(page.locator("#studioMessage")).to_contain_text("저장 충돌")
        assert page.evaluate("mock.people[0].bio") == "TEST concurrent edit"
        assert page.evaluate("mock.removed.length") == before_remove+1
        # Reload the latest row and then simulate an acknowledged-unknown update.
        page.locator('[data-pane="site"]').click()
        page.locator('[data-pane="people"]').click()
        expect(page.locator("#peopleLoadState")).to_contain_text("조회 완료")
        page.locator("#peopleList button").filter(has_text="편집").first.click()
        page.evaluate(PICK, {"width": 900, "height": 900, "marker": marker})
        page.evaluate("mock.losePeopleAck=true")
        before_remove=page.evaluate("mock.removed.length")
        page.locator('#peopleForm button[type="submit"]').click()
        expect(busy).to_have_attribute("aria-busy", "false")
        expect(page.locator("#studioMessage")).to_contain_text("저장 실패 또는 확인 불가")
        expect(page.locator("#personMediaPending")).to_contain_text("people/")
        assert page.evaluate("mock.removed.length") == before_remove
        before_calls=page.evaluate("mock.calls.length")
        page.locator('#peopleForm button[type="submit"]').click()
        expect(page.locator("#studioMessage")).to_contain_text("바로 재저장하지 않습니다")
        assert page.evaluate("mock.calls.length") == before_calls
        page.locator('[data-pane="site"]').click()
        page.locator('[data-pane="people"]').click()
        expect(page.locator("#peopleLoadState")).to_contain_text("조회 완료")

        # Deleting a person also deletes their photo file; a failed removal is reported, not hidden.
        page.locator("#peopleList button").filter(has_text="편집").first.click()
        page.evaluate(PICK, {"width": 900, "height": 900, "marker": marker})
        page.locator('#peopleForm button[type="submit"]').click()
        expect(busy).to_have_attribute("aria-busy", "false")
        third_path = page.evaluate("mock.people[0].photo_url").split("/sfc-media/")[1]
        # Stale delete cannot unlink or remove any file.
        before_remove=page.evaluate("mock.removed.length")
        page.evaluate("mock.people[0].bio='TEST stale delete'")
        page.locator("#peopleList button").filter(has_text="삭제").first.click()
        expect(busy).to_have_attribute("aria-busy", "false")
        expect(page.locator("#studioMessage")).to_contain_text("삭제 충돌")
        assert page.evaluate("mock.removed.length") == before_remove
        # A second reference prevents deletion of a shared file.
        page.evaluate("mock.people.push({...mock.people[0],id:'shared-test',name:'TEST ONLY shared',sort_order:999})")
        page.locator('[data-pane="site"]').click()
        page.locator('[data-pane="people"]').click()
        expect(page.locator("#peopleLoadState")).to_contain_text("조회 완료")
        page.locator("#peopleList button").filter(has_text="삭제").first.click()
        expect(busy).to_have_attribute("aria-busy", "false")
        assert page.evaluate("mock.people.length") == 1
        assert page.evaluate("mock.removed.length") == before_remove
        expect(page.locator("#personMediaPending")).to_contain_text(third_path)
        page.evaluate("mock.removeFail=true")
        page.locator("#peopleList button").filter(has_text="삭제").first.click()
        expect(busy).to_have_attribute("aria-busy", "false")
        expect(page.locator("#studioMessage")).to_contain_text("사진 파일(" + third_path + ")은 지우지 못했어요")
        assert page.evaluate("mock.people.length") == 0
        expect(page.locator("#personMediaPending")).to_contain_text(third_path)

        for width in (390, 360):
            page.set_viewport_size({"width": width, "height": 900})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), width
        assert not errors, errors
        context.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
print("PASS People photo upload: missing-column refusal, resize and metadata strip, people/ path, public allowlist, replace/remove/delete file cleanup (mock only)")
