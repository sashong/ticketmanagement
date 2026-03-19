import { Injectable, inject } from '@angular/core';
import {Auth, authState, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, setPersistence, browserLocalPersistence,
  User,UserCredential} from '@angular/fire/auth';
import {Firestore,doc,setDoc,getDoc,DocumentData,DocumentSnapshot} from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { collection, collectionData } from '@angular/fire/firestore';
import { map } from 'rxjs/operators';
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private auth: Auth = inject(Auth);
  private firestore: Firestore = inject(Firestore);
  
  getUser(): Observable<User | null> {
    return authState(this.auth);
  }

  getTickets(): Observable<any[]> {
    const ticketsRef = collection(this.firestore, 'tickets');
    return collectionData(ticketsRef, { idField: 'id' });
  }

  //Logs in an existing user using email and password.
  async login(email: string, password: string): Promise<User | null> {
    try {
      await setPersistence(this.auth, browserLocalPersistence);
      const cred: UserCredential = await signInWithEmailAndPassword(this.auth, email, password);
      const user = cred.user;

      const userRoleDocRef = doc(this.firestore, `users_roles/${user.uid}`);
      const userRoleSnap: DocumentSnapshot<DocumentData> = await getDoc(userRoleDocRef);

      if (userRoleSnap.exists()) {
        const userData = userRoleSnap.data();
        if (userData['ahmember'] === true) {
          console.log('Login successful: user is ahmember');
          return user;
        } else {
          console.warn('Access denied: user is not ahmember');
          await signOut(this.auth);
          throw new Error('Access denied. You are not an authorized AH member.');
        }
      } else {
        console.warn('User role not found in users_roles');
        await signOut(this.auth);
        throw new Error('User role not found. Please contact admin.');
      }
    } catch (err: any) {
      console.error('Login Error:', err.message);
      throw err;
    }
  }

  //Fetches user profile info from Firestore using UID.
  async getUserData(uid: string): Promise<{ name: string } | null> {
    try {
      const userDocRef = doc(this.firestore, `users_roles/${uid}`);
      const userSnap = await getDoc(userDocRef);
      if (userSnap.exists()) {
        const data = userSnap.data();
        return { name: data['name'] || 'Unknown' };
      } else {
        console.warn('No user data found.');
        return null;
      }
    } catch (err: any) {
      console.error('getUserData error:', err.message);
      return null;
    }
  }

  logout(): Promise<void> {
    return signOut(this.auth);
  }
}
