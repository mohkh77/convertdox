# Test fixtures

Most test PDFs are generated while the tests run (see `tests/e2e/pdf-fixtures.ts`).
These two can't be, so they are checked in:

- `pattern.jp2`: a 120 × 80 JPEG 2000 image (red, green and blue vertical bands on a dark
  20 px grid). It was drawn as a PNG by a small script, then converted on macOS with
  `sips -s format jp2 pattern.png --out pattern.jp2`. Neither Node nor Chromium can encode
  JPEG 2000.
- `password.pdf`: a 2-page PDF made with pdf-lib, then encrypted with
  `qpdf --encrypt --user-password=convertdox --owner-password=owner-convertdox --bits=256 -- plain.pdf password.pdf`
  (AES-256). pdf-lib can't encrypt.
