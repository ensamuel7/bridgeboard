import { useSyncExternalStore } from "react";

const TOKEN_KEY = "bridgeboard.token";
const TEAM_KEY = "bridgeboard.team";
const USER_KEY = "bridgeboard.user";

type Listener = () => void;

const listeners = new Set<Listener>();

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private windows may refuse storage; the session then lasts for the tab.
  }
}

let token = read(TOKEN_KEY);
let teamId = Number(read(TEAM_KEY)) || null;
let userId = Number(read(USER_KEY)) || null;
const signOutSteps = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export const session = {
  token: () => token,
  teamId: () => teamId,
  userId: () => userId,

  // The signed-in user, once /me answers: what outbox entries and the saved cache are keyed by.
  setUser(id: number) {
    if (id === userId) return;

    userId = id;
    write(USER_KEY, String(id));
    emit();
  },

  // Everything that holds one person's data registers here, so signing out or an expired token leaves nothing behind.
  onSignOut(step: () => void) {
    signOutSteps.add(step);
    return () => signOutSteps.delete(step);
  },

  signIn(next: string) {
    token = next;
    write(TOKEN_KEY, next);
    emit();
  },

  signOut() {
    token = null;
    teamId = null;
    userId = null;
    write(TOKEN_KEY, null);
    write(TEAM_KEY, null);
    write(USER_KEY, null);
    signOutSteps.forEach((step) => step());
    emit();
  },

  expire() {
    session.signOut();
  },

  selectTeam(id: number) {
    teamId = id;
    write(TEAM_KEY, String(id));
    emit();
  },

  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useToken() {
  return useSyncExternalStore(session.subscribe, session.token);
}

export function useUserId() {
  return useSyncExternalStore(session.subscribe, session.userId);
}

export function useSelectedTeamId() {
  return useSyncExternalStore(session.subscribe, session.teamId);
}
