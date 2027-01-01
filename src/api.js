export class ApiError extends Error {
  constructor(message, status, detail) {
    super(message)
    this.status = status
    this.detail = detail
  }
}

function getMessage(detail) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((d) => d.msg.replace('Value error, ', '')).join('\n')
  return detail?.message ?? '요청을 처리하지 못했습니다.'
}

async function request(method, path, body) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new ApiError('서버에 연결할 수 없습니다.', 0)
  }
  if (response.status === 204) return null

  const data = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(getMessage(data?.detail), response.status, data?.detail)
  return data
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
}

// 조건식은 MVP에서 AND만 쓰므로 화면에서는 조건 번호의 목록으로 다룬다.
export const toExpression = (ids) =>
  ids.length ? { op: 'AND', args: ids.map((id) => ({ condition_id: id })) } : null
export const toConditionIds = (expression) => expression?.args.map((arg) => arg.condition_id) ?? []
