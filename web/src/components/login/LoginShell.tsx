"use client";

import dynamic from "next/dynamic";

// Halaman login membaca query (?error, ?returnTo) dan memakai animasi DOM, jadi dirender di client saja.
export const LoginShell = dynamic(() => import("./LoginView").then((module) => module.LoginView), { ssr: false });
