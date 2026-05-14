import { Component, HostListener, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../Services/auth.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class HeaderComponent {
  authService = inject(AuthService);

  isOffline: boolean = !navigator.onLine;

  @HostListener('window:offline')
  setOffline() {
    this.isOffline = true;
  }

  @HostListener('window:online')
  setOnline() {
    this.isOffline = false;
  }

  logout() {
    this.authService.logout();
  }
}
