<?php

namespace App\Http\Controllers;

use App\Toolkit\OpenAiReplies;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;

final class ChatController
{
    public function __invoke(Request $request): Response
    {
        $providerEnabled = $request->user()->is_staff && OpenAiReplies::configured();
        if (! $request->isMethod('post')) {
            return $this->page($providerEnabled);
        }

        $mode = $request->input('mode');
        abort_unless(in_array($mode, ['local', 'provider'], true), 400);
        abort_if($mode === 'provider' && ! $providerEnabled, 403);

        // Render directly instead of redirecting so prompts are never flashed to the session store.
        $validator = Validator::make($request->only('message'), ['message' => ['required', 'string', 'max:1000']]);
        if ($validator->fails()) {
            return $this->page($providerEnabled, errors: $validator->errors(), status: 422);
        }
        $message = $validator->validated()['message'];

        if ($mode === 'local') {
            return $this->page($providerEnabled, OpenAiReplies::local($message));
        }

        $key = 'toolkit-chat:'.$request->user()->id;
        if (RateLimiter::tooManyAttempts($key, 1)) {
            return $this->page($providerEnabled, errors: new MessageBag(['message' => 'Wait 15 seconds before another provider request.']), status: 429);
        }
        RateLimiter::hit($key, 15);

        $reply = OpenAiReplies::ask($message);
        if ($reply === null) {
            return $this->page($providerEnabled, errors: new MessageBag(['message' => 'The provider did not return a reply. Try local guidance.']), status: 502);
        }

        return $this->page($providerEnabled, $reply);
    }

    private function page(bool $providerEnabled, ?string $reply = null, ?MessageBag $errors = null, int $status = 200): Response
    {
        $data = ['providerEnabled' => $providerEnabled, 'reply' => $reply];
        if ($errors !== null) {
            $data['errors'] = (new ViewErrorBag)->put('default', $errors);
        }

        return response()->view('toolkit.chat', $data, $status)->header('Cache-Control', 'private, no-store');
    }
}
