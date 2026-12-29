import {useState} from 'react'
import {deleteMeeting} from '../api/meetings'
import MeetingView from '../components/MeetingView'
import UploadForm from '../components/UploadForm'
import MeetingList from '../components/MeetingList'

export default function MeetingsPage() {
    const [meetingId, setMeetingId] = useState(()=> window.location.hash.slice(1))
    const [deleting, setDeleting] = useState(false)
    const [error, setError] = useState('')

    function open(id: string) {
        window.history.replaceState(null, '', id? `#${id}`: window.location.pathname)
        setError('')
        setMeetingId(id)
    }

    async function handleDelete() {
        if (!window.confirm('Apakah Anda yakin ingin menghapus rapat ini? Tindakan ini tidak dapat dibatalkan.')) return
        setDeleting(true)
        try {
            await deleteMeeting(meetingId)
            open('')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Gagal menghapus rapat. Silakan coba lagi.')
        } finally {
            setDeleting(false)
        }
    }

    if (!meetingId){
        return(
            <div className="space-y-8">
                <UploadForm onUploaded={open} />
                <MeetingList onOpen={open} />
            </div>
        )
    } 

    return (
        <div className="space-y-4">
            <MeetingView key={meetingId} meetingId={meetingId} />

            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

            <div className="flex gap-6 justify-center">
                <button onClick = {()=>open('')} className="mx-auto block text-indigo-600 underline">Kembali ke daftar rapat</button>
                <button onClick={handleDelete} disabled={deleting} className="mx-auto block text-red-600 underline">
                    {deleting ? 'Menghapus...' : 'Hapus rapat'}
                </button>
            </div>
        </div>
    )
}