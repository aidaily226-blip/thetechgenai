// One list drives the header dropdown and the /tools page.
// To add a tool: copy an entry, set live: true once its page is published.
export const TOOLS = [
  { slug: 'voice-changer', href: '/tools/voice-changer/', name: 'Voice Changer', icon: '🎙️', tag: 'Audio', desc: 'Change your voice with 77 effects. Free and private.', live: true },
  { slug: 'ppc-calculators', href: '/tools/ppc-calculators/', name: 'PPC Calculators', icon: '📊', tag: 'Marketing', desc: 'ROAS, CPC, CPA, CTR and break-even calculators.', live: false },
  { slug: 'utm-builder', href: '/tools/utm-link-builder/', name: 'UTM Link Builder', icon: '🔗', tag: 'Marketing', desc: 'Build tracked campaign links in seconds.', live: false },
  { slug: 'snippet-preview', href: '/tools/seo-snippet-preview/', name: 'SEO Snippet Preview', icon: '🔍', tag: 'SEO', desc: 'See how your title and description look on Google.', live: false },
  { slug: 'ai-job-quiz', href: '/tools/will-ai-replace-my-job/', name: 'Will AI Replace My Job?', icon: '🤔', tag: 'AI', desc: 'A quick quiz about your job and AI.', live: false },
  { slug: 'robot-compare', href: '/tools/robot-comparison/', name: 'Robot Comparison', icon: '🤖', tag: 'Robotics', desc: 'Compare robots side by side by price and features.', live: false },
  { slug: 'gst-invoice', href: '/tools/gst-calculator-invoice/', name: 'GST & Invoice', icon: '🧾', tag: 'Business', desc: 'GST calculator and a simple invoice maker.', live: false },
]

export const liveTools = () => TOOLS.filter(t => t.live)
