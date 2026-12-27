import fs from 'fs'
import path from 'path'
import type { Metadata } from 'next'
import NavBar from '@/components/NavBar'

export const metadata: Metadata = {
  title: 'Third-Party Notices',
  description: 'Licences and notices for the third-party software and AI models used by ConvertDox, including BiRefNet and ONNX Runtime.',
  alternates: { canonical: 'https://convertdox.com/third-party-notices' },
}

function licence(file: string): string {
  return fs.readFileSync(path.join(process.cwd(), 'public/third-party', file), 'utf-8').trim()
}

const h2 = { fontSize: '22px', fontWeight: 700, color: '#0F2A4A', margin: '36px 0 12px' } as const
const p = { fontSize: '15px', color: '#334155', lineHeight: 1.7, margin: '0 0 12px' } as const
const pre = {
  background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '16px',
  fontSize: '12.5px', lineHeight: 1.55, color: '#334155', whiteSpace: 'pre-wrap' as const, overflowX: 'auto' as const, margin: '0 0 12px',
}
const link = { color: '#E85D04', fontWeight: 600 } as const

export default function ThirdPartyNoticesPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'var(--font-jakarta),system-ui,sans-serif' }}>
      <NavBar />
      <main style={{ maxWidth: '900px', margin: '40px auto 80px', padding: '0 24px' }}>
        <div style={{ background: 'white', borderRadius: '16px', padding: '40px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
          <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#0F2A4A', margin: '0 0 16px' }}>Third-Party Notices</h1>
          <p style={p}>
            ConvertDox uses the open-source software and AI models listed below. We are grateful to their authors.
            Each is used under its own licence, reproduced here as its terms require.
          </p>

          <h2 style={h2}>BiRefNet Lite (Background Remover model)</h2>
          <p style={p}>
            Background Remover runs <strong>BiRefNet Lite 512</strong> (FP16 ONNX export) in your browser. Your browser downloads it
            from Hugging Face: <a style={link} href="https://huggingface.co/studioludens/birefnet-lite-512/tree/4a3c40c36c94093cc1e724d9ea428b8fa4b57dc7" target="_blank" rel="noopener noreferrer">studioludens/birefnet-lite-512</a>,
            revision <code>4a3c40c36c94093cc1e724d9ea428b8fa4b57dc7</code>, file <code>onnx/model_fp16.onnx</code>.
            It is a converted copy of <a style={link} href="https://huggingface.co/ZhengPeng7/BiRefNet_lite" target="_blank" rel="noopener noreferrer">ZhengPeng7/BiRefNet_lite</a> from
            the <a style={link} href="https://github.com/ZhengPeng7/BiRefNet" target="_blank" rel="noopener noreferrer">BiRefNet</a> project
            (Zheng et al., &ldquo;Bilateral Reference for High-Resolution Dichotomous Image Segmentation&rdquo;, CAAI Artificial Intelligence Research, 2024).
            Both are released under the MIT License.
          </p>
          <pre style={pre}>{licence('BiRefNet-Lite-512-LICENSE.txt')}</pre>
          <p style={p}>
            Original BiRefNet licence: <a style={link} href="/third-party/BiRefNet-LICENSE.txt">BiRefNet-LICENSE.txt</a>
            {' '}(<a style={link} href="https://github.com/ZhengPeng7/BiRefNet/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">source</a>).
            Export licence source: <a style={link} href="https://huggingface.co/studioludens/birefnet-lite-512/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">studioludens/birefnet-lite-512 LICENSE</a>.
          </p>

          <h2 style={h2}>ONNX Runtime Web 1.31.1</h2>
          <p style={p}>
            Background Remover runs the model with <a style={link} href="https://github.com/microsoft/onnxruntime" target="_blank" rel="noopener noreferrer">ONNX Runtime Web</a> 1.31.1,
            served from our own site. ONNX Runtime is released under the MIT License. Its WebAssembly build includes
            third-party components listed in Microsoft&apos;s{' '}
            <a style={link} href="/third-party/onnxruntime-ThirdPartyNotices.txt">ThirdPartyNotices.txt</a>
            {' '}(<a style={link} href="https://github.com/microsoft/onnxruntime/blob/v1.31.1/ThirdPartyNotices.txt" target="_blank" rel="noopener noreferrer">source</a>).
          </p>
          <pre style={pre}>{licence('onnxruntime-LICENSE.txt')}</pre>

          <h2 style={h2}>BG0</h2>
          <p style={p}>
            Parts of Background Remover&apos;s browser checks (which browsers and graphics cards can run the model on WebGPU) are adapted from{' '}
            <a style={link} href="https://github.com/opencoredev/bg0" target="_blank" rel="noopener noreferrer">BG0</a>
            {' '}(commit <code>fa4d37b7e9aede9ed71c36fc5e66af1fba81b1c5</code>), copyright the BG0 authors, licensed under the Apache License, Version 2.0.
            ConvertDox modified the adapted code. BG0&apos;s repository does not include a NOTICE file. The full licence text
            is in <a style={link} href="/third-party/BG0-Apache-2.0-LICENSE.txt">BG0-Apache-2.0-LICENSE.txt</a>
            {' '}(<a style={link} href="https://github.com/opencoredev/bg0/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">source</a>).
          </p>
          <pre style={pre}>{`Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.`}</pre>

          <h2 style={h2}>Questions</h2>
          <p style={{ ...p, marginBottom: 0 }}>
            If you believe a notice is missing or incorrect, contact <a style={link} href="mailto:info@convertdox.com">info@convertdox.com</a>.
          </p>
        </div>
      </main>
    </div>
  )
}
