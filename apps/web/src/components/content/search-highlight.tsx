import { Fragment } from 'react'

type Segment = {
  text: string
  highlighted: boolean
}

function parseHighlight(text: string): Segment[] {
  return text.split(/(<mark>|<\/mark>)/).reduce<{ highlighted: boolean; segments: Segment[] }>(
    (state, part) => {
      if (part === '<mark>') return { ...state, highlighted: true }
      if (part === '</mark>') return { ...state, highlighted: false }
      if (part.length === 0) return state
      return {
        ...state,
        segments: [...state.segments, { text: part, highlighted: state.highlighted }],
      }
    },
    { highlighted: false, segments: [] },
  ).segments
}

export function SearchHighlight({ text }: { text: string }) {
  return (
    <>
      {parseHighlight(text).map((segment, index) =>
        segment.highlighted ? (
          <mark key={index}>{segment.text}</mark>
        ) : (
          <Fragment key={index}>{segment.text}</Fragment>
        ),
      )}
    </>
  )
}
