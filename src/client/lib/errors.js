/** Human text for one Remote failure or thrown error. */
export function failureText(error) {
  if (error !== null && typeof error === 'object') {
    if (typeof error.message === 'string' && error.message !== '') return error.message
    if (typeof error.code === 'string' && error.code !== '') return error.code
  }
  return error === undefined || error === null ? '' : String(error)
}

/** Schedule input error code carried by a Remote failure, when present. */
export function failureCode(error) {
  if (error === null || typeof error !== 'object') return undefined
  const details = error.details
  if (details !== null && typeof details === 'object' && typeof details.code === 'string') return details.code
  return undefined
}
