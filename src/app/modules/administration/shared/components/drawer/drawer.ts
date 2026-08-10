import { Component } from '@angular/core';
import { MatSidenavModule } from '@angular/material/sidenav';

@Component({
  selector:'app-drawer',
  standalone:true,
  imports:[
    MatSidenavModule
  ],
  templateUrl:'./drawer.html',
  styleUrl:'./drawer.scss'
})
export class DrawerComponent{}