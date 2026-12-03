// One list drives the header dropdown and the /tools page.
// To add a tool: copy an entry, set live: true once its page is published.
export const TOOLS = [
  { slug: 'video-studio', href: '/video-studio/', name: 'Video Studio', icon: '🎬', tag: 'Video', desc: 'Join clips, add Fire Portal and other transitions, and export.', live: true, isNew: true },
  { slug: 'voice-changer', href: '/tools/voice-changer/', name: 'Voice Changer', icon: '🎙️', tag: 'Audio', desc: 'Change your voice with 77 effects. Free and private.', live: true },
  { slug: 'ppc-calculators', href: '/tools/ppc-calculators/', name: 'PPC Calculators', icon: '📊', tag: 'Marketing', desc: 'ROAS, CPC, CPA, CTR and break-even calculators.', live: true },
  { slug: 'utm-builder', href: '/tools/utm-link-builder/', name: 'UTM Link Builder', icon: '🔗', tag: 'Marketing', desc: 'Build tracked campaign links in seconds.', live: true },
  { slug: 'snippet-preview', href: '/tools/seo-snippet-preview/', name: 'SEO Snippet Preview', icon: '🔍', tag: 'SEO', desc: 'See how your title and description look on Google.', live: true },
  { slug: 'ai-job-quiz', href: '/tools/will-ai-replace-my-job/', name: 'Will AI Replace My Job?', icon: '🤔', tag: 'AI', desc: 'A quick quiz about your job and AI.', live: true },
  { slug: 'robot-compare', href: '/tools/robot-comparison/', name: 'Robot Comparison', icon: '🤖', tag: 'Robotics', desc: 'Compare robots side by side by price and features.', live: true },
  { slug: 'gst-invoice', href: '/tools/gst-calculator-invoice/', name: 'GST & Invoice', icon: '🧾', tag: 'Business', desc: 'GST calculator and a simple invoice maker.', live: true },
  { slug: 'image-compressor', href: '/tools/image-compressor/', name: 'Image Compressor', icon: '🖼️', tag: 'Images', desc: 'Shrink and resize JPG, PNG and WebP. No upload.', live: true },
  { slug: 'pdf-merge-split', href: '/tools/pdf-merge-split/', name: 'PDF Merge & Split', icon: '📄', tag: 'PDF', desc: 'Combine PDFs or pull out pages. No upload.', live: true },
  { slug: 'qr-code', href: '/tools/qr-code-generator/', name: 'QR Code Generator', icon: '📱', tag: 'Utility', desc: 'QR codes for links, Wi-Fi, email and phone.', live: true },
  { slug: 'word-counter', href: '/tools/word-counter/', name: 'Word Counter', icon: '📝', tag: 'Writing', desc: 'Words, characters, reading time and post limits.', live: true },
  { slug: 'image-studio', href: '/tools/image-studio/', name: 'Image Studio', icon: '✂️', tag: 'Images', desc: 'Remove backgrounds, crop, resize and convert images.', live: true },
  { slug: 'seo-checker', href: '/tools/seo-checker/', name: 'SEO Checker', icon: '✅', tag: 'SEO', desc: 'Paste your page and keyword to get an on-page SEO score.', live: true },
]

export const liveTools = () => TOOLS.filter(t => t.live)
