
import AddCaseForms from "@/components/ui/AddCaseForms"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import UpdateCaseForm from "@/components/ui/UpdateCaseForm"


const LawyerAdminDashboard = () => {

    return (
        <div>
            <Dialog>
                <DialogTrigger render={

                    <button className="bg-blue-500 text-white px-4 py-2 rounded">Add Case</button>
                } 
                />
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Add a case</DialogTitle>

                    </DialogHeader>

                    <AddCaseForms />
                </DialogContent>
            </Dialog>


            <Dialog>
                <DialogTrigger render={

                    <button className="bg-blue-500 text-white px-4 py-2 rounded">Update Case</button>
                } 
                />
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Update a case</DialogTitle>

                    </DialogHeader>

                    <UpdateCaseForm  />
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default LawyerAdminDashboard
