/**
 * Builds a tiny ONNX model with the same input and output as BiRefNet Lite
 * (input_image [1,3,512,512] -> output_image [1,1,512,512]) so browser tests can run
 * the real worker, ONNX Runtime and PNG output without downloading the 98 MB model.
 *
 * output = ReduceMean(input over channels) * 8, so bright pixels become foreground
 * and dark pixels become background.
 */

/** Protobuf varint for small non-negative integers (all values here are < 2^31). */
function varint(n: number): number[] {
  const out: number[] = []
  let v = n
  do {
    let byte = v & 0x7f
    v = Math.floor(v / 128)
    if (v) byte |= 0x80
    out.push(byte)
  } while (v)
  return out
}
const key = (field: number, wire: number) => varint((field << 3) | wire)
const int = (field: number, value: number) => [...key(field, 0), ...varint(value)]
const bytes = (field: number, data: number[] | Uint8Array) => [...key(field, 2), ...varint(data.length), ...data]
const str = (field: number, s: string) => bytes(field, [...new TextEncoder().encode(s)])

function valueInfo(name: string, dims: number[]): number[] {
  const shape = dims.flatMap(d => bytes(1, int(1, d)))
  const tensorType = [...int(1, 1 /* FLOAT */), ...bytes(2, shape)]
  return [...str(1, name), ...bytes(2, bytes(1, tensorType))]
}

export function tinySegmentationModel(): Uint8Array {
  const scale = new Uint8Array(new Float32Array([8]).buffer)
  const initializer = [...int(2, 1 /* FLOAT */), ...str(8, 'scale'), ...bytes(9, scale)]
  const axes = [...str(1, 'axes'), ...int(8, 1), ...int(20, 7 /* INTS */)]
  const keepdims = [...str(1, 'keepdims'), ...int(3, 1), ...int(20, 2 /* INT */)]
  const reduce = [...str(1, 'input_image'), ...str(2, 'mean'), ...str(3, 'reduce'), ...str(4, 'ReduceMean'), ...bytes(5, axes), ...bytes(5, keepdims)]
  const mul = [...str(1, 'mean'), ...str(1, 'scale'), ...str(2, 'output_image'), ...str(3, 'mul'), ...str(4, 'Mul')]
  const graph = [
    ...bytes(1, reduce),
    ...bytes(1, mul),
    ...str(2, 'tiny-birefnet-stand-in'),
    ...bytes(5, initializer),
    ...bytes(11, valueInfo('input_image', [1, 3, 512, 512])),
    ...bytes(12, valueInfo('output_image', [1, 1, 512, 512])),
  ]
  const opset = [...str(1, ''), ...int(2, 13)]
  return new Uint8Array([...int(1, 7 /* IR version */), ...str(2, 'convertdox-tests'), ...bytes(7, graph), ...bytes(8, opset)])
}
