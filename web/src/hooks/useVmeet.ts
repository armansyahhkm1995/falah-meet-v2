"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { UnauthenticatedError, redirectToLogin, vmeetApi } from "@/services/vmeetApi";

const handleAuthError = (error: Error) => {
  if (error instanceof UnauthenticatedError) redirectToLogin();
};

export function useAuthProviders() {
  return useQuery({ queryKey: ["authProviders"], queryFn: vmeetApi.getAuthProviders, staleTime: Infinity });
}

export function useCurrentUser() {
  return useQuery({ queryKey: ["currentUser"], queryFn: vmeetApi.getCurrentUser, retry: false, staleTime: Infinity });
}

export function useCreateRoom() {
  return useMutation({ mutationFn: vmeetApi.createRoom, onError: handleAuthError });
}

// Token dibuat saat user menekan "Gabung" (TTL 10 menit), bukan saat halaman dibuka.
export function useJoinRoom(code: string) {
  return useMutation({ mutationFn: () => vmeetApi.createRoomToken(code), onError: handleAuthError });
}
