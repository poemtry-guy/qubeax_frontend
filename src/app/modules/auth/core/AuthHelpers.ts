/* eslint-disable @typescript-eslint/no-explicit-any */
import Swal from 'sweetalert2'
import { AuthModel } from './_models'
import { refreshToken, REFRESH_TOKEN_URL, LOGIN_URL } from './_requests'

const AUTH_LOCAL_STORAGE_KEY = 'kt-auth-react-v'
const getAuth = (): AuthModel | undefined => {
	if (!localStorage) {
		return
	}

	const lsValue: string | null = localStorage.getItem(AUTH_LOCAL_STORAGE_KEY)
	if (!lsValue) {
		return
	}

	try {
		const auth: AuthModel = JSON.parse(lsValue) as AuthModel
		if (auth) {
			// You can easily check auth_token expiration also
			return auth
		}
	} catch (error) {
		console.error('AUTH LOCAL STORAGE PARSE ERROR', error)
	}
}

const setAuth = (auth: AuthModel) => {
	if (!localStorage) {
		return
	}

	try {
		const lsValue = JSON.stringify(auth)
		localStorage.setItem(AUTH_LOCAL_STORAGE_KEY, lsValue)
	} catch (error) {
		console.error('AUTH LOCAL STORAGE SAVE ERROR', error)
	}
}

const removeAuth = () => {
	if (!localStorage) {
		return
	}

	try {
		localStorage.removeItem(AUTH_LOCAL_STORAGE_KEY)
	} catch (error) {
		console.error('AUTH LOCAL STORAGE REMOVE ERROR', error)
	}
}

export function setupAxios(axios: any) {
	axios.defaults.headers.Accept = 'application/json'
	axios.interceptors.request.use(
		(config: { headers: { Authorization: string } }) => {
			const auth = getAuth()
			if (auth && auth.accessToken) {
				config.headers.Authorization = `Bearer ${auth.accessToken}`
			}

			return config
		},
		(err: any) => Promise.reject(err)
	)

	axios.interceptors.response.use(
		(response: any) => {
			return response
		},
		async (err: any) => {
			const originalConfig = err.config
			if (originalConfig.url !== LOGIN_URL && originalConfig.url !== REFRESH_TOKEN_URL) {
				// Access Token was expired
				if ((err.response.status === 401 || err.response.status === 403) && !originalConfig._retry) {
					originalConfig._retry = true

					try {
						const auth = getAuth()
						const refresh_token = auth?.refreshToken
						if (refresh_token) {
							const { data } = await refreshToken(refresh_token)
							setAuth(data)
							axios.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`
							originalConfig.headers['Authorization'] = `Bearer ${data.accessToken}`
							return axios(originalConfig)
						}
						// If there is no refresh token, we should redirect to login
						throw new Error('No refresh token available')
					} catch (_error) {
						removeAuth()
						if (!window.location.pathname.includes('/auth/login')) {
							Swal.fire({
								title: '로그인 세션이 만료되었습니다.',
								text: '로그인 세션이 만료되어 로그인 페이지로 이동합니다. 다시 로그인 해 주세요.',
								icon: 'error',
								confirmButtonText: '로그인',
							}).then(() => {
								window.location.href = '/auth/login'
							})
						}
						return Promise.reject(_error)
					}
				}
			}

			return Promise.reject(err)
		}
	)
}

export { getAuth, setAuth, removeAuth, AUTH_LOCAL_STORAGE_KEY }
