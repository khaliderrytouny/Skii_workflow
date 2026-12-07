<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password', 'role', 'dept', 'is_active'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /** @var list<string> */
    public const ROLES = ['ceo', 'ro', 'team'];

    /** @var list<string> */
    public const DEPARTMENTS = [
        'Social Media',
        'Blog & SEO',
        'Infographie',
        'Développement',
        'Audiovisuel',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    public function isManager(): bool
    {
        return in_array($this->role, ['ceo', 'ro'], true);
    }

    /**
     * Enforce Workflow V2.2 validation authority: CEO validates Développement; RO validates all other departments.
     */
    public function canValidateDepartment(?string $dept): bool
    {
        return ($this->role === 'ro' && $dept !== 'Développement')
            || ($this->role === 'ceo' && $dept === 'Développement');
    }

    public function spaces(): BelongsToMany
    {
        return $this->belongsToMany(WorkflowSpace::class, 'workflow_space_user', 'user_id', 'space_id')
            ->withTimestamps();
    }

    public function templates(): HasMany
    {
        return $this->hasMany(WorkflowTemplate::class, 'user_id');
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(WorkflowTask::class, 'user_id');
    }

    public function sentMessages(): HasMany
    {
        return $this->hasMany(WorkflowMessage::class, 'from_user_id');
    }

    public function receivedMessages(): BelongsToMany
    {
        return $this->belongsToMany(WorkflowMessage::class, 'workflow_message_recipient', 'user_id', 'message_id')
            ->withPivot('read_at');
    }

    public function replies(): HasMany
    {
        return $this->hasMany(WorkflowReply::class, 'user_id');
    }

    public function privateMessages(): HasMany
    {
        return $this->hasMany(WorkflowPrivateMessage::class, 'collaborator_id');
    }

    public function remarks(): HasMany
    {
        return $this->hasMany(WorkflowRemark::class, 'user_id');
    }

    public function crmMember(): HasOne
    {
        return $this->hasOne(CrmMember::class, 'user_id');
    }
}
