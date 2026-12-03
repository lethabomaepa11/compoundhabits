<script lang="ts">
	let { large = false }: { large?: boolean } = $props();
</script>

<div class:large class="growth-art" aria-hidden="true">
	<svg viewBox="0 0 320 300" fill="none"
		><circle cx="164" cy="149" r="118" stroke="currentColor" stroke-opacity=".12" /><circle
			cx="164"
			cy="149"
			r="86"
			stroke="currentColor"
			stroke-opacity=".1"
		/><path d="M67 262H270" stroke="currentColor" stroke-opacity=".25" /><path
			d="M165 261C165 203 159 152 181 86"
			stroke="currentColor"
			stroke-width="2"
		/><path
			d="M166 218C126 220 102 199 106 164C139 158 167 177 166 218Z"
			fill="currentColor"
			opacity=".7"
		/><path
			d="M166 183C201 188 235 163 233 125C194 118 168 143 166 183Z"
			fill="currentColor"
			opacity=".9"
		/><path
			d="M171 143C142 142 124 119 133 94C161 95 181 114 171 143Z"
			fill="currentColor"
			opacity=".5"
		/><path d="M177 104C204 101 222 81 217 56C189 58 176 79 177 104Z" fill="currentColor" /><path
			d="M169 221C146 210 131 191 119 178M169 180C193 164 211 148 222 135M173 140L141 103M180 102L208 66"
			stroke="var(--art-vein, #fbfaf5)"
			stroke-width="1"
			opacity=".7"
		/><circle cx="84" cy="100" r="4" fill="currentColor" opacity=".5" /><path
			d="M253 199V211M247 205H259M83 226V234M79 230H87"
			stroke="currentColor"
			stroke-width="1.5"
		/></svg
	>
</div>
