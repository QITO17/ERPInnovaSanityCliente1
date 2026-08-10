import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ModuleCard } from '../../interfaces/moduleCard.interface';
import { modulesCards } from '../../modules/moduleCard.module';
import { AppFooter } from "../../../../layouts/components/app-footer/app-footer";
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
    
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, AppFooter, AppHeader  ],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class HomeComponent {

  private readonly router = inject(Router);

  modules: ModuleCard[] = modulesCards;
  logo = 'assets/logos/logo_1.png';
  logoUrl = '/assets/logos/logo_1.png';

  showMenu = false;
  

  open(module: ModuleCard) {

    this.router.navigate([module.route]);

  }

  logout() {

    localStorage.clear();

    this.router.navigate(['/login']);

  }

}