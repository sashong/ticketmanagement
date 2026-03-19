import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Auth, signInWithEmailAndPassword } from '@angular/fire/auth';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
  standalone: true,
  imports: [
    FormsModule, 
    CommonModule],
})
export class LoginComponent {
  showLogin = true;
  showSignUp = false;
  showPassword = false;
  loginData = { email: '', password: '' };
  signUpData = { name: '', email: '', password: '' };

  constructor(
    private router: Router,
    private cdRef: ChangeDetectorRef,
    private auth: Auth,
    private authService: AuthService 
  ) {}

  //Hides login, shows signup, and forces Angular to re-render
  switchToSignUp() {
    this.showLogin = false;
    this.showSignUp = true;
    this.cdRef.detectChanges();
  }

  //hides signup, shows login, and forces re-rendering
  switchToLogin() {
    this.showLogin = true;
    this.showSignUp = false;
    this.cdRef.detectChanges();
  }

  //Password visibility
  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  //login logic
  async onLogin(): Promise<void> {
    try {
      await signInWithEmailAndPassword(
        this.auth,
        this.loginData.email,
        this.loginData.password
      );
      await this.router.navigate(['/dashboard']);
    } catch (error: any) {
      alert('Login failed: ' + error.message);
    }
  }
}
