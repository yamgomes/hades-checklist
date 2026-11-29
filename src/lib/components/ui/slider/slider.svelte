<script lang="ts">
  import { Slider as SliderPrimitive } from "bits-ui";

  let {
    value,
    max,
    step = 1,
    valueText,
    labelledBy,
    describedBy,
    onValueChange,
  }: {
    value: number;
    max: number;
    step?: number;
    valueText: string;
    labelledBy: string;
    describedBy: string;
    onValueChange: (value: number) => void;
  } = $props();
</script>

<SliderPrimitive.Root
  type="single"
  {value}
  {max}
  {step}
  {onValueChange}
  class="relative flex h-8 w-full touch-none items-center select-none"
  data-slot="slider"
>
  <span
    class="relative h-1.5 w-full overflow-hidden rounded-full bg-background"
    data-slot="slider-track"
  >
    <SliderPrimitive.Range
      class="absolute h-full bg-primary"
      data-slot="slider-range"
    />
  </span>
  <SliderPrimitive.Thumb
    index={0}
    aria-labelledby={labelledBy}
    aria-describedby={describedBy}
    aria-valuetext={valueText}
    class="block size-4 rounded-full border border-primary bg-background shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/70"
    data-slot="slider-thumb"
  />
</SliderPrimitive.Root>
