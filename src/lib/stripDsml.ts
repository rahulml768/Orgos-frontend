/** Strip DeepSeek DSML tool markup leaked into assistant text. */
export function stripDsmlMarkup(text: string): string {
  if (!text) return ''
  let norm = text.replace(/\uFF5C/g, '|').replace(/｜/g, '|')
  const patterns = [
    /<\|+\s*DSML\s*\|+>tool_calls\s*>[\s\S]*?<\/\|+\s*DSML\s*\|+>\s*tool_calls>/gi,
    /<\|+\s*DSML\s*\|+tool_calls\s*>[\s\S]*?<\/\|+\s*DSML\s*\|+tool_calls>/gi,
    /<\|+\s*DSML\s*\|+>invoke[^>]*>[\s\S]*?<\/\|+\s*DSML\s*\|+>\s*invoke>/gi,
    /<\|+\s*DSML\s*\|+invoke[^>]*>[\s\S]*?<\/\|+\s*DSML\s*\|+invoke>/gi,
    /<\|+\s*DSML\s*\|+>[\s\S]*?<\/\|+\s*DSML\s*\|+>\s*(?:tool_calls|invoke)>/gi,
    /<\|+\s*DSML\s*\|+[\s\S]*?<\/\|+\s*DSML\s*\|+(?:tool_calls|invoke)>/gi,
  ]
  for (let i = 0; i < 8; i++) {
    const prev = norm
    for (const pat of patterns) norm = norm.replace(pat, '')
    if (norm === prev) break
  }
  norm = norm.replace(/<\|+\s*DSML\s*\|+[^>]*>[\s\S]*/gi, '')
  return norm.replace(/\n{3,}/g, '\n\n').trim()
}

/** True when text is mostly DSML / tool noise after stripping. */
export function isDsmlNoise(text: string): boolean {
  const cleaned = stripDsmlMarkup(text)
  return cleaned.length < 40 && /DSML|invoke\s+name=/i.test(text)
}
