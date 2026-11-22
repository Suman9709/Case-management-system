import { createBrowserRouter } from "react-router-dom";
import { AuthLayout } from "../Layout/AuthLayout";
import LoginPage from "@/Pages/LoginPage";
import { Customerlayout } from "@/Layout/CustomerLayout";
import LawyerAdminDashboard from "@/Pages/LawyerAdminDashboard";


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
    },
    {
        element: <Customerlayout/>,
        children:[
            {
                path: "/LawyerAdminDashboard",
                element: <LawyerAdminDashboard/>
            }
        ],
    }
])