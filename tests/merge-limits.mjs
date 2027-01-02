// Run with node --test tests/merge-limits.mjs on Node 24.
import assert from 'node:assert/strict'
import test from 'node:test'
import { MERGE_MAX_TOTAL_BYTES, MERGE_MAX_TOTAL_MB, mergeTotalError, totalBytes } from '../src/lib/merge-limits.ts'

const MB = 1024 * 1024

test('the limit matches the server: 300 MB of 1024 × 1024 bytes', () => {
  assert.equal(MERGE_MAX_TOTAL_MB, 300)
  assert.equal(MERGE_MAX_TOTAL_BYTES, 300 * MB)
})

test('PDFs that add up to 300 MB or less are allowed', () => {
  assert.equal(mergeTotalError([]), '')
  assert.equal(mergeTotalError([{ size: 100 * MB }, { size: 100 * MB }, { size: 100 * MB }]), '')
  assert.equal(totalBytes([{ size: 1 }, { size: 2 }]), 3)
})

test('one byte over the limit is refused with a clear message', () => {
  const msg = mergeTotalError([{ size: 150 * MB }, { size: 150 * MB + 1 }])
  assert.match(msg, /add up to 300\.1 MB/)
  assert.match(msg, /up to 300 MB at a time/)
  assert.match(msg, /Nothing has been uploaded/)
})
