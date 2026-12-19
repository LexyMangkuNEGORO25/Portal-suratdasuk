<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClusterController;
use App\Http\Controllers\Api\DocumentFolderController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\SharedDocumentController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    Route::middleware('role:admin')->group(function () {
        Route::get('/roles', [RoleController::class, 'index']);
        Route::get('/clusters', [ClusterController::class, 'index']);

        Route::get('/users', [UserController::class, 'index'])->middleware('permission:users.view');
        Route::post('/users', [UserController::class, 'store'])->middleware('permission:users.create');
        Route::get('/users/{id}', [UserController::class, 'show'])->middleware('permission:users.view');
        Route::put('/users/{id}', [UserController::class, 'update'])->middleware('permission:users.update');
        Route::patch('/users/{id}/status', [UserController::class, 'updateStatus'])->middleware('permission:users.delete,users.update');
    });

    // Arsip Dokumen Bersama — Folder
    Route::get('/shared-document-folders', [DocumentFolderController::class, 'index'])->middleware('permission:document_folder.view');
    Route::post('/shared-document-folders', [DocumentFolderController::class, 'store'])->middleware('permission:document_folder.create');
    Route::put('/shared-document-folders/{id}', [DocumentFolderController::class, 'update'])->whereNumber('id')->middleware('permission:document_folder.update');
    Route::delete('/shared-document-folders/{id}', [DocumentFolderController::class, 'destroy'])->whereNumber('id')->middleware('permission:document_folder.delete');
    Route::post('/shared-document-folders/{id}/unlock', [DocumentFolderController::class, 'unlock'])->whereNumber('id')->middleware('permission:document_folder.view');
    Route::put('/shared-document-folders/{id}/access-key', [DocumentFolderController::class, 'setAccessKey'])->whereNumber('id')->middleware('permission:document_folder.update');
    Route::delete('/shared-document-folders/{id}/access-key', [DocumentFolderController::class, 'resetAccessKey'])->whereNumber('id')->middleware('permission:document_folder.update');

    // Arsip Dokumen Bersama — Dokumen
    Route::get('/shared-documents', [SharedDocumentController::class, 'index'])->middleware('permission:shared_document.view');
    Route::post('/shared-documents', [SharedDocumentController::class, 'store'])->middleware('permission:shared_document.create');
    Route::get('/shared-documents/{id}', [SharedDocumentController::class, 'show'])->whereNumber('id')->middleware('permission:shared_document.view');
    Route::put('/shared-documents/{id}', [SharedDocumentController::class, 'update'])->whereNumber('id')->middleware('permission:shared_document.update');
    Route::delete('/shared-documents/{id}', [SharedDocumentController::class, 'destroy'])->whereNumber('id')->middleware('permission:shared_document.delete');
    Route::get('/shared-documents/{id}/download', [SharedDocumentController::class, 'download'])->whereNumber('id')->middleware('permission:shared_document.download');
});
