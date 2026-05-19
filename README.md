# pi-slash-anywhere

Pi extension enabling slash-command autocomplete anywhere in prompt editor, not only at start of first line.

## What it does

- detects slash tokens like `/skill:name` anywhere in current line
- reuses Pi base slash autocomplete provider
- applies selected completion back into original line without losing surrounding text
- installs custom editor on session start

## Install

Copy or symlink into Pi extensions, or install from git when supported.

Current local source originally lived at `~/.pi/agent/extensions/slash-anywhere.ts`.
