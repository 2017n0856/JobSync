export const formatQueryParams = (params: Record<string, unknown>): Record<string, string | number> => {
  const formatted: Record<string, string | number> = {}
  
  Object.keys(params).forEach(key => {
    const value = params[key]
    
    if (value !== undefined && value !== null && value !== '') {
      if (typeof value === 'number') {
        formatted[key] = value
      } else if (typeof value === 'boolean') {
        formatted[key] = value.toString()
      } else if (typeof value === 'string') {
        formatted[key] = value.trim()
      } else {
        formatted[key] = String(value)
      }
    }
  })
  
  return formatted
}

export const buildQueryString = (params: Record<string, unknown>): string => {
  const formatted = formatQueryParams(params)
  const searchParams = new URLSearchParams()
  
  Object.keys(formatted).forEach(key => {
    searchParams.append(key, formatted[key].toString())
  })
  
  return searchParams.toString()
} 