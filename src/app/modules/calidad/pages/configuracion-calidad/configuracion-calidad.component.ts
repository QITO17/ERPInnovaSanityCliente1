import { Component, OnInit, inject, signal } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { MaestroTabComponent } from '../../components/maestro-tab/maestro-tab.component';
import { ReglasParametroTabComponent } from '../../components/reglas-parametro-tab/reglas-parametro-tab.component';
import { CriteriosTabComponent } from '../../components/criterios-tab/criterios-tab.component';
import { CategoriaElemento, MaestroConfig, TipoCampo, UnidadMedida } from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';

@Component({selector:'app-configuracion-calidad', standalone:true,
  imports:[MatTabsModule, AppHeader, AppFooter, MaestroTabComponent, ReglasParametroTabComponent,CriteriosTabComponent],
  templateUrl:'./configuracion-calidad.component.html', styleUrl:'./configuracion-calidad.component.scss'})
export class ConfiguracionCalidadComponent implements OnInit {
  private readonly api=inject(CalidadApiService);
  readonly unidades=signal<UnidadMedida[]>([]);
  readonly tiposCampo=signal<TipoCampo[]>([]);
  readonly categorias=signal<CategoriaElemento[]>([]);
  readonly tabsIniciales:MaestroConfig[]=[
    {key:'tipos-inspeccion',titulo:'Tipos de inspección',camposExtra:[]},
    {key:'unidades-medida',titulo:'Unidades de medida',camposExtra:['simbolo']},
    {key:'parametros',titulo:'Parámetros',camposExtra:['configuracionParametro']},
  ];
  readonly tabsChecklists:MaestroConfig[]=[
    {key:'categorias-elemento',titulo:'Categorías',camposExtra:['orden']},
    {key:'elementos-inspeccion',titulo:'Elementos',camposExtra:['categoriaElementoId','orden']},
  ];
  readonly tabsFinales:MaestroConfig[]=[
    {key:'niveles-severidad',titulo:'Severidades',camposExtra:['orden']},
    {key:'tipos-accion',titulo:'Tipos de acción',camposExtra:[]},
    {key:'lugares-inspeccion',titulo:'Lugares de inspección',camposExtra:[]},
    {key:'tipos-campo',titulo:'Tipos de campo (técnico)',camposExtra:['permiteOpciones','permiteUnidad']},
  ];
  ngOnInit():void{
    this.api.listar<UnidadMedida>('unidades-medida').subscribe(r=>this.unidades.set(r.data));
    this.api.listar<TipoCampo>('tipos-campo').subscribe(r=>this.tiposCampo.set(r.data));
    this.api.listar<CategoriaElemento>('categorias-elemento').subscribe(r=>this.categorias.set(r.data.filter(x=>x.estado)));
  }
}
