@if ($items->previousPageUrl() || $items->hasMorePages())
    <nav class="foundation-pagination" aria-label="Pagination">
        @if ($items->previousPageUrl())
            <a class="button outline" href="{{ $items->previousPageUrl() }}">Previous</a>
        @endif
        @if ($items->nextPageUrl())
            <a class="button outline" href="{{ $items->nextPageUrl() }}">Next</a>
        @endif
    </nav>
@endif
