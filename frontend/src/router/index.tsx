import { createBrowserRouter } from "react-router-dom";
import { AuthLayout } from "../Layout/AuthLayout";
import LoginPage from "@/Pages/LoginPage";
export const router = createBrowserRouter([
    {
        element: <AuthLayout/>,
        children:[
            {
                path: "/",
                element: <LoginPage/>
            },
            {
                path:"/adminlogin",
                element: <LoginPage/>
            }
        ]
    }
])