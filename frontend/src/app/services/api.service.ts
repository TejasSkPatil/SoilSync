import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  get<T>(endpoint: string, fallback: (err: HttpErrorResponse) => T): Observable<T> {
    const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return this.http
      .get<T>(`${this.baseUrl}${normalizedPath}`)
      .pipe(catchError((err: HttpErrorResponse) => of(fallback(err))));
  }

  post<TBody, TResponse>(
    endpoint: string,
    body: TBody,
    fallback: (err: HttpErrorResponse) => TResponse
  ): Observable<TResponse> {
    const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return this.http
      .post<TResponse>(`${this.baseUrl}${normalizedPath}`, body)
      .pipe(catchError((err: HttpErrorResponse) => of(fallback(err))));
  }
}
