import {Outlet} from "react-router-dom"

export const AuthLayout = () => {
    return (
        <div className="flex flex-col min-h-screen bg-background text-foreground" >
            <main>
              <Outlet/>
            </main>
        </div>
    )
}