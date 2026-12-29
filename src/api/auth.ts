import {api, tokenStore} from "./client"

export interface RegisterData{
    username: string,
    display_name: string,
    password: string,
    email?: string //dibuat optional dulu

}

interface authResponse{
    access_token: string,
    token_type: string
}

export async function register(data: RegisterData){
    const hasil = await api<authResponse>("/api/auth/register", {
        method: "POST",
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(data),
    })
    tokenStore.set(hasil.access_token)
}

//login
export async function login(username: string, password: string){
    const hasil = await api<authResponse>("/api/auth/login", {
        method: "POST",
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({username, password}),
    })
    tokenStore.set(hasil.access_token)
}

export interface User{
    id: String
    username: String
    display_name: String
    email: String | null
    role: string
}

export const getMe = () => api<User>("/api/auth/me")

export async function logout(){
    try{
        await api("/api/auth/logout", {
            method: "POST"
        })
    } finally {
        //sesi lokal dihapus walaupun permintaan logout gagal
        tokenStore.clear()
    }
}