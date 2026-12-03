<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import type { Habit, HabitSystem } from '#lib/types/habits.js';
	let { habits = [], systems = [] }: { habits?: Habit[]; systems?: HabitSystem[] } = $props();
</script>

<Sidebar.Root>
	<Sidebar.Header
		><a href={resolve('/(app)')} class="px-2 py-3 text-lg font-semibold">Your habits</a
		></Sidebar.Header
	>
	<Sidebar.Content>
		{#each [...systems, { id: null, name: 'Ungrouped' }] as system (system.id)}
			{@const grouped = habits.filter((habit) => habit.system_id === system.id)}
			{#if system.id || grouped.length}
				<Sidebar.Group>
					<Sidebar.GroupLabel>{system.name}</Sidebar.GroupLabel>
					<Sidebar.GroupContent>
						<Sidebar.Menu>
							{#each grouped as habit (habit.id)}
								<Sidebar.MenuItem>
									<Sidebar.MenuButton isActive={page.params.slug === habit.id}>
										{#snippet child({ props })}<a
												href={resolve('/(app)/habit/[slug]', { slug: habit.id })}
												{...props}>{habit.name}</a
											>{/snippet}
									</Sidebar.MenuButton>
								</Sidebar.MenuItem>
							{/each}
						</Sidebar.Menu>
						{#if !grouped.length}<p class="px-2 text-xs text-muted-foreground">
								No habits yet
							</p>{/if}
					</Sidebar.GroupContent>
				</Sidebar.Group>
			{/if}
		{/each}
		{#if !habits.length && !systems.length}<p class="p-4 text-sm text-muted-foreground">
				Your systems and habits will appear here.
			</p>{/if}
	</Sidebar.Content>
	<Sidebar.Rail />
</Sidebar.Root>
