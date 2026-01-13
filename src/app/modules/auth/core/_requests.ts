import axios from "axios";
import { AuthModel, UserModel } from "./_models";

const API_URL = import.meta.env.VITE_APP_API_URL;

export const GET_USER_BY_ACCESSTOKEN_URL = `${API_URL}/v1/auth/verify`;
export const LOGIN_URL = `${API_URL}/v1/auth`;
export const REFRESH_TOKEN_URL = `${API_URL}/v1/auth/refresh`;
export const REGISTER_URL = `${API_URL}/v1/register`;
export const REQUEST_PASSWORD_URL = `${API_URL}/v1/forgot_password`;
export const LOGOUT_URL = `${API_URL}/v1/auth/logout`; // Add this line

// Server should return AuthModel
export function login(loginId: string, password: string) {
	return axios.post<AuthModel>(LOGIN_URL, {
		loginId,
		password,
	});
}

// Server should return AuthModel
export function refreshToken(refreshToken: string) {
	return axios.post<AuthModel>(REFRESH_TOKEN_URL, {
		refreshToken,
	});
}

// Server should return AuthModel
export function register(
	email: string,
	firstname: string,
	lastname: string,
	password: string,
	password_confirmation: string
) {
	return axios.post(REGISTER_URL, {
		email,
		first_name: firstname,
		last_name: lastname,
		password,
		password_confirmation,
	});
}

// Server should return object => { result: boolean } (Is Email in DB)
export function requestPassword(email: string) {
	return axios.post<{ result: boolean }>(REQUEST_PASSWORD_URL, {
		email,
	});
}

export function getUserByToken(token: string) {
	return axios.post<UserModel>(GET_USER_BY_ACCESSTOKEN_URL, {
		accessToken: token,
	});
}

export function changePassword(userId: number, password: string, currentPassword: string) {
	return axios.put(`${API_URL}/v1/info/user/pwdchange`, {
		userId,
		password,
		currentPassword,
	});
}

export function logoutApi() { // Add this new function
  return axios.post(LOGOUT_URL);
}
