<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\WorkflowMessage;
use App\Models\WorkflowReply;
use App\Models\WorkflowSpace;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WorkflowMessageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $weekIso = $request->query('week_iso');

        $query = WorkflowMessage::query()
            ->with(['sender:id,name,role', 'recipients:id,name,dept']);

        if (is_string($weekIso) && $weekIso !== '') {
            $query->whereDate('week_iso', $weekIso);
        }

        if (! $user->isManager()) {
            $query->whereHas('recipients', fn ($q) => $q->where('users.id', $user->id))
                ->with(['replies' => fn ($q) => $q->where('user_id', $user->id)->with('user:id,name,dept')]);
        } else {
            $query->with('replies.user:id,name,dept');
        }

        return response()->json([
            'data' => $query->orderByDesc('published_at')->orderByDesc('id')->get(),
        ]);
    }

    /**
     * Publish a broadcast communication and freeze deduplicated active collaborator recipients.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'week_iso' => ['nullable', 'date'],
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string'],
            'links' => ['nullable', 'string'],
            'audiences' => ['required', 'array', 'min:1'],
            'audiences.*' => ['string', 'max:120'],
        ]);

        [$recipientIds, $labels] = $this->resolveAudience($validated['audiences']);

        if ($recipientIds === []) {
            return response()->json(['message' => 'Aucun collaborateur actif dans les destinataires.'], 422);
        }

        $weekIso = (string) ($validated['week_iso'] ?? now()->startOfWeek()->toDateString());

        $message = DB::transaction(function () use ($validated, $weekIso, $recipientIds, $labels, $request): WorkflowMessage {
            $msg = WorkflowMessage::query()->create([
                'week_iso' => $weekIso,
                'from_user_id' => $request->user()->id,
                'title' => trim((string) $validated['title']),
                'body' => trim((string) $validated['body']),
                'links' => isset($validated['links']) ? trim((string) $validated['links']) : null,
                'audience_label' => implode(' · ', array_unique($labels)),
                'published_at' => now(),
            ]);

            $msg->recipients()->attach($recipientIds);

            return $msg->load(['sender:id,name,role', 'recipients:id,name,dept']);
        });

        $count = count($recipientIds);

        return response()->json([
            'message' => "Communication publiée à {$count} destinataire(s).",
            'data' => $message,
        ], 201);
    }

    public function markRead(Request $request, WorkflowMessage $message): JsonResponse
    {
        $updated = $message->recipients()
            ->updateExistingPivot($request->user()->id, ['read_at' => now()]);

        if ($updated === 0) {
            return response()->json(['message' => 'Destinataire introuvable pour ce message.'], 404);
        }

        return response()->json(['message' => 'Message marqué comme lu.']);
    }

    /**
     * Collaborator sends a private reply to a broadcast message destined to the RO.
     */
    public function reply(Request $request, WorkflowMessage $message): JsonResponse
    {
        $user = $request->user();

        if (! $message->recipients()->where('users.id', $user->id)->exists()) {
            return response()->json(['message' => 'Vous n’êtes pas destinataire de cette communication.'], 403);
        }

        $validated = $request->validate([
            'body' => ['required', 'string'],
        ]);

        $reply = WorkflowReply::query()->create([
            'message_id' => $message->id,
            'user_id' => $user->id,
            'body' => trim((string) $validated['body']),
        ]);

        $reply->load('user:id,name,dept');

        return response()->json([
            'message' => 'Réponse privée envoyée au RO.',
            'data' => $reply,
        ], 201);
    }

    /**
     * Expand audience tokens ('all', 'dept:*', 'space:*', 'person:*') into active collaborator IDs.
     *
     * @param  list<string>  $tokens
     * @return array{0: list<int>, 1: list<string>}
     */
    private function resolveAudience(array $tokens): array
    {
        $activeCollabs = User::query()
            ->where('role', 'team')
            ->where('is_active', true)
            ->get(['id', 'name', 'dept']);

        $activeIds = $activeCollabs->pluck('id')->all();
        $recipients = [];
        $labels = [];

        foreach ($tokens as $token) {
            if ($token === 'all') {
                $labels[] = 'Toutes les équipes';
                array_push($recipients, ...$activeIds);
            } elseif (str_starts_with($token, 'dept:')) {
                $dept = substr($token, 5);
                $labels[] = $dept;
                array_push($recipients, ...$activeCollabs->where('dept', $dept)->pluck('id')->all());
            } elseif (str_starts_with($token, 'space:')) {
                $spaceId = (int) substr($token, 6);
                $space = WorkflowSpace::query()->where('is_active', true)->with('members:id')->find($spaceId);
                if ($space !== null) {
                    $prefix = $space->kind === 'project' ? 'Projet' : 'Groupe';
                    $labels[] = "{$prefix} : {$space->name}";
                    array_push($recipients, ...$space->members->pluck('id')->all());
                }
            } elseif (str_starts_with($token, 'person:')) {
                $personId = (int) substr($token, 7);
                $person = $activeCollabs->firstWhere('id', $personId);
                if ($person !== null) {
                    $labels[] = $person->name;
                    $recipients[] = $person->id;
                }
            }
        }

        $deduped = array_values(array_intersect(array_unique($recipients), $activeIds));

        return [$deduped, $labels];
    }
}
