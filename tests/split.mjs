// Run with node --test tests/split.mjs on Node 24.
import assert from 'node:assert/strict'
import test from 'node:test'
import { planSplit } from '../src/components/PDFEditor/split.ts'

const pages = Array.from({ length: 8 }, (_, i) => ({ pageNumber: i + 1, toDelete: i === 3 }))
const range = (startPage, endPage) => ({ startPage, endPage })

function outputs(mode, ranges = []) {
  const plan = planSplit(pages, mode, '3', ranges)
  assert.equal(plan.error, '')
  const kept = pages.filter(p => !p.toDelete).map(p => p.pageNumber)
  return plan.ranges.map(({ start, end }) => kept.slice(start - 1, end))
}

test('automatic modes group retained pages', () => {
  assert.deepEqual(outputs('single'), [[1], [2], [3], [5], [6], [7], [8]])
  assert.deepEqual(outputs('group'), [[1, 2, 3], [5, 6, 7], [8]])
})

test('custom boundaries use original pages, skip empty ranges and allow overlap', () => {
  assert.deepEqual(outputs('custom', [range('1', '4'), range('4', '4'), range('4', '6'), range('5', '8')]),
    [[1, 2, 3], [5, 6], [5, 6, 7, 8]])
})

test('invalid and empty splits return a reason without any partial downloads', () => {
  const invalid = plan => {
    assert.ok(plan.error)
    assert.deepEqual(plan.ranges, [])
  }
  for (const value of ['', '0', '2.5', '9']) {
    invalid(planSplit(pages, 'group', value, []))
    invalid(planSplit(pages, 'custom', '2', [range('1', '2'), range('1', value)]))
  }
  for (const ranges of [[], [range('4', '4')], [range('6', '2')]]) {
    invalid(planSplit(pages, 'custom', '2', ranges))
  }
  invalid(planSplit([{ pageNumber: 1, toDelete: true }], 'single', '1', []))
})
