<script lang="ts">
	// Assembled at runtime so the address never appears in the markup.
	const user = [99, 111, 110, 116, 97, 99, 116];
	const host = [114, 98, 114, 105, 116, 116, 111, 110, 46, 100, 101, 118];

	function openMail() {
		const address =
			String.fromCharCode(...user) + String.fromCharCode(64) + String.fromCharCode(...host);
		window.location.href = `mailto:${address}`;
	}
</script>

<button
	type="button"
	onclick={openMail}
	class="cursor-pointer transition-colors hover:text-stone-900 dark:hover:text-stone-100"
	aria-label="Email Ryan"
>
	Email
</button>
