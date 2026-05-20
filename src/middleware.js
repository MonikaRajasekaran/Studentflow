import {NextResponse}
from "next/server";


export function middleware(req){

const path=
req.nextUrl.pathname;


/*
Later:
read role from session
redirect unauthorized
*/


return NextResponse.next();

}


export const config={

matcher:[
"/superadmin/:path*",
"/admin/:path*",
"/faculty/:path*",
"/student/:path*"
]

}