import axios from 'axios';

export async function requestApi(token, onExpired, path, method = 'GET', body) {
  try {
    const res = await axios({
      url: '/api' + path,
      method,
      data: body,
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    });
    return res.status === 204 ? null : res.data;
  } catch (e) {
    if (e.response?.status === 401 && token) {
      onExpired();
    }
    const detail = e.response?.data?.detail;
    throw Error(
      e.response?.status === 401
        ? token
          ? 'Your session has expired. Please sign in again.'
          : 'Incorrect email or password.'
        : !e.response
          ? 'Unable to connect to the server. Please try again.'
          : Array.isArray(detail)
            ? detail
                .map(
                  (x) =>
                    `${x.loc?.at(-1)?.replaceAll('_', ' ') || 'Field'}: ${x.msg || 'Invalid value'}`,
                )
                .join('; ')
            : typeof detail === 'string'
              ? detail
              : 'Request failed. Please try again.',
    );
  }
}
