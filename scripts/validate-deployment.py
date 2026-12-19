#!/usr/bin/env python3
import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


class ArtifactValidator(HTMLParser):
    def __init__(self, root, page):
        super().__init__(convert_charrefs=True)
        self.root = root
        self.page = page
        self.errors = []
        self.json_chunks = None

    def require_file(self, value):
        if not isinstance(value, str) or not value:
            return
        url = urlsplit(value)
        if url.scheme or url.netloc or not url.path:
            return
        path = unquote(url.path)
        target = self.root / path.lstrip('/') if path.startswith('/') else self.page.parent / path
        if not target.is_file():
            self.errors.append(f'{self.page.name}: missing {value}')

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {'img', 'script', 'video', 'audio', 'source', 'track', 'iframe'}:
            self.require_file(attrs.get('src'))
        if tag == 'video':
            self.require_file(attrs.get('poster'))
        if tag == 'link':
            self.require_file(attrs.get('href'))
        if tag == 'script' and attrs.get('type', '').lower() == 'application/json':
            self.json_chunks = []

    def handle_data(self, data):
        if self.json_chunks is not None:
            self.json_chunks.append(data)

    def handle_endtag(self, tag):
        if tag != 'script' or self.json_chunks is None:
            return
        text = ''.join(self.json_chunks)
        self.json_chunks = None
        try:
            data = json.loads(text)
        except json.JSONDecodeError as error:
            self.errors.append(f'{self.page.name}: invalid embedded gallery JSON: {error}')
            return
        self.validate_gallery(data)

    def validate_gallery(self, data):
        if not isinstance(data, (dict, list)):
            self.errors.append(f'{self.page.name}: gallery JSON must be an object or array')
            return
        images = data if isinstance(data, list) else data.get('images')
        if not isinstance(images, list):
            self.errors.append(f'{self.page.name}: gallery JSON must contain an images array')
            return
        base = data.get('basePath', '') if isinstance(data, dict) else ''
        if not isinstance(base, str):
            self.errors.append(f'{self.page.name}: gallery paths must be strings')
            return
        thumbs = data.get('thumbsPath', f'{base.rstrip("/")}/thumbs' if base else '') if isinstance(data, dict) else ''
        if not isinstance(thumbs, str):
            self.errors.append(f'{self.page.name}: gallery paths must be strings')
            return
        base, thumbs = base.rstrip('/'), thumbs.rstrip('/')
        for item in images:
            if isinstance(item, str):
                self.require_file(f'{thumbs}/{item}' if thumbs else item)
                self.require_file(f'{base}/{item}' if base else item)
            elif isinstance(item, dict):
                if isinstance(item.get('path'), str) and isinstance(item.get('filename'), str):
                    self.require_file(item.get('thumb') or item['path'])
                    self.require_file(item.get('full') or item['path'])
                elif isinstance(item.get('file'), str):
                    name = item['file']
                    self.require_file(item.get('thumb') or (f'{thumbs}/{name}' if thumbs else name))
                    self.require_file(item.get('full') or (f'{base}/{name}' if base else name))
                else:
                    self.require_file(item.get('thumb'))
                    self.require_file(item.get('full'))
                self.require_file(item.get('src'))
                self.require_file(item.get('thumbWebp'))
            else:
                self.errors.append(f'{self.page.name}: invalid gallery image entry')


def validate(root):
    errors = []
    pages = sorted(root.glob('*.html'))
    if not pages:
        return [f'{root}: no HTML pages in deployment artifact']
    for page in pages:
        parser = ArtifactValidator(root, page)
        parser.feed(page.read_text(encoding='utf-8'))
        parser.close()
        errors.extend(parser.errors)
    return errors


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python3 scripts/validate-deployment.py <artifact-directory>')
    errors = validate(Path(sys.argv[1]))
    if errors:
        raise SystemExit('\n'.join(errors))
    print('Deployment artifact references are valid.')
