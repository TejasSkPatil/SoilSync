import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router, TitleStrategy } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthStateService } from './core/services/auth-state.service';
import { LanguageService } from './core/i18n/language.service';
import { LocalizePipe } from './core/i18n/localize.pipe';
import { effect, inject, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './components/navbar/navbar.component';
import { FooterComponent } from './components/footer/footer.component';
import { ToastContainerComponent } from './shared';

@Component({
  imports: [LocalizePipe, RouterOutlet, NavbarComponent, FooterComponent, ToastContainerComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly auth = inject(AuthStateService);
  private readonly language = inject(LanguageService);

  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly titles = inject(TitleStrategy);
  private readonly navigation = toSignal(this.router.events.pipe(filter(event => event instanceof NavigationEnd)));

  constructor() {
    effect(() => {
      this.navigation();
      const page = this.titles.buildTitle(this.router.routerState.snapshot);
      if (page) this.title.setTitle(page.split(' — ').map(part => this.language.localize(part)).join(' — '));
    });
    effect(() => {
      const preferred = this.auth.user()?.preferredLanguage;
      if (preferred) void this.language.syncAuthenticatedPreference(preferred);
    });
  }
}
