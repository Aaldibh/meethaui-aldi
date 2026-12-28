import {api, tokenStore} from "./client"

export interface registerData{
    username: string,
    display_name: string,
    password: string,
    email?: string //dibuat optional dulu

}

interface authResponse{
    access_token: string,
    token_type: string
}

export async function register(data: registerData){
    const hasil = await api<authResponse>("/api/auth/register", {
        method: "POST",
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(data),
    })
    tokenStore.set(hasil.access_token)
}