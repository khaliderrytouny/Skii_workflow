<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations for Workflow V2.2 domain.
     */
    public function up(): void
    {
        // Espaces collaboratifs (Projets & Groupes)
        Schema::create('workflow_spaces', function (Blueprint $table) {
            $table->id();
            $table->enum('kind', ['project', 'group'])->index();
            $table->string('name', 191);
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['kind', 'name']);
        });

        // Membres des espaces (WorkflowSpace.m)
        Schema::create('workflow_space_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('space_id')->constrained('workflow_spaces')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['space_id', 'user_id']);
        });

        // Objectifs hebdomadaires (Global ou par pôle)
        Schema::create('workflow_goals', function (Blueprint $table) {
            $table->id();
            $table->date('week_iso')->index();
            $table->string('scope', 60); // 'Global' ou nom du pôle
            $table->text('body');
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['week_iso', 'scope']);
        });

        // Modèles d'actions récurrentes
        Schema::create('workflow_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('detail')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        // Pivot modèles <-> espaces
        Schema::create('workflow_template_space', function (Blueprint $table) {
            $table->id();
            $table->foreignId('template_id')->constrained('workflow_templates')->cascadeOnDelete();
            $table->foreignId('space_id')->constrained('workflow_spaces')->cascadeOnDelete();

            $table->unique(['template_id', 'space_id']);
        });

        // Actions clés hebdomadaires (WorkflowTask)
        Schema::create('workflow_tasks', function (Blueprint $table) {
            $table->id();
            $table->date('week_iso')->index();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('template_id')->nullable()->constrained('workflow_templates')->nullOnDelete();
            $table->string('title');
            $table->text('detail')->nullable();
            $table->date('due_date')->index();
            $table->enum('status', ['todo', 'doing', 'review', 'correction', 'blocked', 'done'])
                ->default('todo')
                ->index();
            $table->text('links')->nullable();
            $table->text('note')->nullable();
            $table->text('feedback')->nullable();
            $table->foreignId('validated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('validated_at')->nullable();
            $table->timestamps();
        });

        // Pivot tâches <-> espaces (le collaborateur doit être membre)
        Schema::create('workflow_task_space', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained('workflow_tasks')->cascadeOnDelete();
            $table->foreignId('space_id')->constrained('workflow_spaces')->cascadeOnDelete();

            $table->unique(['task_id', 'space_id']);
        });

        // Communications hebdomadaires (WorkflowMsg)
        Schema::create('workflow_messages', function (Blueprint $table) {
            $table->id();
            $table->date('week_iso')->index();
            $table->foreignId('from_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('body');
            $table->text('links')->nullable();
            $table->string('audience_label');
            $table->timestamp('published_at')->useCurrent();
            $table->timestamps();
        });

        // Destinataires figés et dédupliqués à l'envoi (WorkflowMsg.rec)
        Schema::create('workflow_message_recipient', function (Blueprint $table) {
            $table->id();
            $table->foreignId('message_id')->constrained('workflow_messages')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamp('read_at')->nullable();

            $table->unique(['message_id', 'user_id']);
        });

        // Réponses privées des collaborateurs aux communications (destinées au RO)
        Schema::create('workflow_replies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('message_id')->constrained('workflow_messages')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->text('body');
            $table->timestamps();
        });

        // Messagerie privée 1-to-1 Collaborateur <-> RO
        Schema::create('workflow_private_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('collaborator_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('from_user_id')->constrained('users')->cascadeOnDelete();
            $table->text('body');
            $table->timestamps();
        });

        // Drive interne (liens HTTPS classés par catégorie et visibilité)
        Schema::create('workflow_resources', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('category', 80)->index();
            $table->string('url', 1000);
            $table->text('description')->nullable();
            $table->string('visibility', 120)->default('all')->index(); // 'all' | 'dept:*' | 'space:*'
            $table->boolean('is_active')->default(true)->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // Analyses / remarques hebdomadaires des collaborateurs (WorkflowData.rem)
        Schema::create('workflow_remarks', function (Blueprint $table) {
            $table->id();
            $table->date('week_iso')->index();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->text('body');
            $table->timestamps();

            $table->unique(['week_iso', 'user_id']);
        });
    }

    /**
     * Reverse the migrations in exact dependency order.
     */
    public function down(): void
    {
        Schema::dropIfExists('workflow_remarks');
        Schema::dropIfExists('workflow_resources');
        Schema::dropIfExists('workflow_private_messages');
        Schema::dropIfExists('workflow_replies');
        Schema::dropIfExists('workflow_message_recipient');
        Schema::dropIfExists('workflow_messages');
        Schema::dropIfExists('workflow_task_space');
        Schema::dropIfExists('workflow_tasks');
        Schema::dropIfExists('workflow_template_space');
        Schema::dropIfExists('workflow_templates');
        Schema::dropIfExists('workflow_goals');
        Schema::dropIfExists('workflow_space_user');
        Schema::dropIfExists('workflow_spaces');
    }
};
