import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ModuleCard } from '../../home/interfaces/moduleCard.interface';
import { modulesCards2 } from '../../home/modules/moduleCard.module';
import { AdminModule } from './models/adminModule';
import { AppHeader } from '../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../layouts/components/app-footer/app-footer';
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, AppHeader, AppFooter],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {

  private readonly router = inject(Router);

   modules: ModuleCard[] = modulesCards2;
  

  open(module: AdminModule) {
    this.router.navigate([module.route]);
  }

}