import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { VersionFormato } from '../../models/calidad.models';

@Component({selector:'app-version-dialog',standalone:true,imports:[ReactiveFormsModule,MatDialogModule,MatButtonModule,MatFormFieldModule,MatInputModule],
template:`<h2 mat-dialog-title>Nueva versión</h2><mat-dialog-content><form class="grid" [formGroup]="form">
<mat-form-field appearance="outline"><mat-label>Número de versión</mat-label><input matInput type="number" formControlName="numeroVersion"></mat-form-field>
<mat-form-field appearance="outline"><mat-label>Vigencia desde</mat-label><input matInput type="date" formControlName="fechaVigenciaDesde"></mat-form-field>
<mat-form-field appearance="outline"><mat-label>Vigencia hasta</mat-label><input matInput type="date" formControlName="fechaVigenciaHasta"></mat-form-field>
<mat-form-field appearance="outline" class="full"><mat-label>Observaciones</mat-label><textarea matInput formControlName="observaciones"></textarea></mat-form-field>
</form></mat-dialog-content><mat-dialog-actions align="end"><button mat-button mat-dialog-close>Cancelar</button><button mat-flat-button color="primary" (click)="guardar()">Crear borrador</button></mat-dialog-actions>`,styles:[`.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 16px;min-width:560px;padding-top:8px}.full{grid-column:1/-1}@media(max-width:650px){.grid{min-width:0;grid-template-columns:1fr}.full{grid-column:auto}}`]})
export class VersionDialogComponent{
 private readonly fb=inject(FormBuilder);private readonly ref=inject(MatDialogRef<VersionDialogComponent>);readonly siguiente=inject<number>(MAT_DIALOG_DATA);
 readonly form=this.fb.group({numeroVersion:[this.siguiente,[Validators.required,Validators.min(1)]],fechaVigenciaDesde:[new Date().toISOString().slice(0,10),Validators.required],fechaVigenciaHasta:[''],observaciones:['']});
 guardar():void{this.form.markAllAsTouched();if(this.form.invalid)return;const b=this.form.getRawValue();if(b.fechaVigenciaHasta&&b.fechaVigenciaHasta<b.fechaVigenciaDesde!){this.form.controls.fechaVigenciaHasta.setErrors({range:true});return;}this.ref.close({numeroVersion:b.numeroVersion!,fechaVigenciaDesde:b.fechaVigenciaDesde!,fechaVigenciaHasta:b.fechaVigenciaHasta||null,observaciones:b.observaciones||null,estadoVersion:'BORRADOR'} satisfies Partial<VersionFormato>);}
}
