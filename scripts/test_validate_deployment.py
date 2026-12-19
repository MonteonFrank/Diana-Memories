import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


VALIDATOR = Path(__file__).with_name('validate-deployment.py')


class ValidateDeploymentTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def write(self, name, content=''):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding='utf-8')

    def run_validator(self):
        return subprocess.run(
            [sys.executable, str(VALIDATOR), str(self.root)],
            text=True,
            capture_output=True,
            check=False,
        )

    def test_future_album_and_external_images(self):
        self.write('2027/new-album/photo.jpg')
        self.write('2027/new-album/thumbs/photo.jpg')
        self.write('index.html', '''
            <img src="https://example.com/image.jpg">
            <script type="application/json">
              {"basePath":"./2027/new-album","images":["photo.jpg"]}
            </script>
        ''')
        result = self.run_validator()
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_missing_gallery_image_and_static_image_fail(self):
        self.write('index.html', '''
            <img src="./missing.jpg">
            <script type="application/json">
              [{"thumb":"./thumb.jpg","full":"./full.jpg"}]
            </script>
        ''')
        result = self.run_validator()
        self.assertNotEqual(result.returncode, 0)
        for name in ('missing.jpg', 'thumb.jpg', 'full.jpg'):
            self.assertIn(name, result.stderr)

    def test_invalid_gallery_json_fails_with_page_name(self):
        self.write('album.html', '<script type="application/json">{"images": [}</script>')
        result = self.run_validator()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('album.html: invalid embedded gallery JSON', result.stderr)


if __name__ == '__main__':
    unittest.main()
