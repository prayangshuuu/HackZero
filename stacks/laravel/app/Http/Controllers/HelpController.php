<?php

namespace App\Http\Controllers;

use App\Models\HelpArticle;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

final class HelpController
{
    public function browse(Request $request): View
    {
        $search = $request->validate(['search' => ['nullable', 'string', 'max:100']])['search'] ?? '';
        $articles = HelpArticle::query()->where('published', true)
            ->when($search !== '', fn ($query) => $query->where(
                fn ($filter) => $filter->whereLike('title', '%'.$search.'%')
                    ->orWhereLike('category', '%'.$search.'%')->orWhereLike('body', '%'.$search.'%')
            ))
            ->orderBy('category')->orderBy('title')->orderBy('id')->simplePaginate(24)->withQueryString();

        return view('help.browse', compact('articles', 'search'));
    }

    public function read(int $article): View
    {
        $article = HelpArticle::query()->where('published', true)->findOrFail($article);

        return view('help.read', compact('article'));
    }

    public function index(): View
    {
        $articles = HelpArticle::query()->latest('updated_at')->orderByDesc('id')->simplePaginate(25);

        return view('help.manage', compact('articles'));
    }

    public function create(): View
    {
        return view('help.form', ['article' => null]);
    }

    public function store(Request $request): RedirectResponse
    {
        $article = HelpArticle::query()->create($this->details($request));

        return to_route('help.manage.edit', $article)->with('status', 'Article created.');
    }

    public function edit(HelpArticle $article): View
    {
        return view('help.form', compact('article'));
    }

    public function update(Request $request, HelpArticle $article): RedirectResponse
    {
        $article->update($this->details($request));

        return to_route('help.manage.edit', $article)->with('status', 'Article updated.');
    }

    public function destroy(Request $request, HelpArticle $article): RedirectResponse
    {
        $request->validate(['confirm' => ['accepted']]);
        $article->delete();

        return to_route('help.manage.index')->with('status', 'Article deleted.');
    }

    private function details(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'category' => ['required', 'string', 'max:80'],
            'body' => ['required', 'string', 'max:12000'],
            'published' => ['required', 'boolean'],
        ]);
    }
}
