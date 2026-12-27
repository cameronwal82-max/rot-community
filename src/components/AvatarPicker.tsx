"use client";

import { useEffect, useState } from "react";
import { AvatarFace, CharacterMark } from "@/components/CharacterMark";
import { GamerTicket, actualName } from "@/components/GamerTicket";
import { TitlePicker } from "@/components/TitlePicker";
import { AVATAR_COLORS, EMOJI_CATEGORIES, ICON_CATEGORIES } from "@/lib/constants";
import { unlockMovieName } from "@/lib/format";
import { movieAvatarValue } from "@/lib/movieUnlocks";
import { characterForTag, shuffleTags, TAG_CATEGORIES } from "@/lib/ranks";
import { STYLE_CATEGORIES, styleUnlocked, TAG_STYLES } from "@/lib/tagStyles";

type Preview = {
  display_name: string;
  first_name?: string | null;
  avatar_emoji: string | null;
  avatar_color: string;
  avatar_photo?: string | null;
};

type MovieUnlock = {
  slug: string;
  title: string;
  avatarName: string;
  tag: string;
  motif: string;
};

export function AvatarPicker({
  preview,
  emoji,
  color,
  tag,
  tagStyle = "ticket",
  photo,
  customLocked,
  hideTag = false,
  seenCount = 0,
  owned = [],
  seenMovies = [],
  movieUnlocks = [],
  points = 0,
  onEmoji,
  onColor,
  onTag,
  onTagStyle,
  onPhoto,
}: {
  preview: Preview;
  emoji: string;
  color: string;
  tag: string;
  tagStyle?: string;
  photo: string;
  customLocked?: boolean;
  hideTag?: boolean;
  extraTags?: string[];
  seenCount?: number;
  owned?: string[];
  seenMovies?: string[];
  movieUnlocks?: MovieUnlock[];
  points?: number;
  onEmoji: (value: string) => void;
  onColor: (value: string) => void;
  onTag: (value: string) => void;
  onTagStyle?: (value: string) => void;
  onPhoto: (file: File | null) => void;
}) {
  const [tagCategory, setTagCategory] = useState<(typeof TAG_CATEGORIES)[number]["id"]>("titles");
  const [styleCategory, setStyleCategory] = useState<(typeof STYLE_CATEGORIES)[number]["id"]>("classic");
  const [emojiCategory, setEmojiCategory] = useState<(typeof EMOJI_CATEGORIES)[number]["id"]>("movie");
  const [iconCategory, setIconCategory] = useState<(typeof ICON_CATEGORIES)[number]["id"]>("comics");
  const categoryTags = TAG_CATEGORIES.find((item) => item.id === tagCategory)?.tags ?? TAG_CATEGORIES[0].tags;
  const [tags, setTags] = useState(() => shuffleTags([...categoryTags], 6));
  useEffect(() => {
    setTags(shuffleTags([...categoryTags], Math.min(6, categoryTags.length)));
  }, [tagCategory]);
  const previewTag = tag.trim() || "Director";
  const emojiChoices = EMOJI_CATEGORIES.find((item) => item.id === emojiCategory)?.emoji ?? EMOJI_CATEGORIES[0].emoji;
  const iconChoices = ICON_CATEGORIES.find((item) => item.id === iconCategory)?.icons ?? ICON_CATEGORIES[0].icons;
  const styleChoices = TAG_STYLES.filter((style) => style.category === styleCategory);
  const seen = new Set(seenMovies);
  const januaryUnlocks = movieUnlocks.filter((item) => item.slug);

  function pickTag(item: string) {
    onTag(item);
    const character = characterForTag(item);
    if (character) onEmoji(`icon:${character.icon}`);
  }

  return (
    <div className="avatar-picker stack">
      <div className="tag-card">
        <span className="avatar" style={{ background: color, width: 56, height: 56 }}>
          {photo ? <img src={photo} alt="" /> : <AvatarFace emoji={emoji} name={preview.first_name || preview.display_name || "?"} size={56} />}
        </span>
        <div className="member-id">
          <GamerTicket tag={previewTag} style={tagStyle} />
          <strong className="member-real-name">{actualName({ first_name: preview.first_name, display_name: preview.display_name || "You" })}</strong>
        </div>
      </div>
      {hideTag ? null : (
        <label className="label">
          Gamer tag
          <input value={tag} onChange={(event) => onTag(event.target.value)} maxLength={40} placeholder="Optional" />
        </label>
      )}
      <TitlePicker
        tag={tag}
        username={actualName({ first_name: preview.first_name, display_name: preview.display_name || "You" })}
        emoji={emoji}
        photo={photo}
        color={color}
        points={points}
        seenCount={seenCount}
        seenMovies={seenMovies}
        movieUnlocks={movieUnlocks}
        onTag={pickTag}
      />
      <div className="tag-cats">
        {TAG_CATEGORIES.map((item) => (
          <button key={item.id} type="button" className={tagCategory === item.id ? "on" : ""} onClick={() => setTagCategory(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="tag-picks">
        {tags.map((item) => (
          <button key={item} type="button" className={tag === item ? "on" : ""} onClick={() => pickTag(item)}>
            {item}
          </button>
        ))}
        <button type="button" onClick={() => setTags(shuffleTags([...categoryTags], Math.min(6, categoryTags.length)))}>
          Shuffle
        </button>
      </div>
      {januaryUnlocks.length ? (
        <div className="tag-picks">
          {januaryUnlocks.map((item) => {
            const locked = !seen.has(item.slug);
            return (
              <button key={item.slug} type="button" className={tag === item.tag ? "on" : ""} disabled={locked} onClick={() => onTag(item.tag)}>
                {locked ? `${item.tag} · Watch ${unlockMovieName(item.title)}` : item.tag}
              </button>
            );
          })}
        </div>
      ) : null}
      {onTagStyle ? (
        <>
          <div className="tag-cats">
            {STYLE_CATEGORIES.map((item) => (
              <button key={item.id} type="button" className={styleCategory === item.id ? "on" : ""} onClick={() => setStyleCategory(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="label-styles">
            {styleChoices.map((style) => {
              const unlocked = styleUnlocked(style.id, seenCount, owned);
              return (
                <button
                  key={style.id}
                  type="button"
                  className={tagStyle === style.id ? "on" : ""}
                  disabled={!unlocked}
                  onClick={() => onTagStyle(style.id)}
                >
                  <GamerTicket tag={previewTag} style={style.id} />
                  <span>{unlocked ? style.label : `${style.label} · locked`}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : null}
      <div className="tag-cats">
        {EMOJI_CATEGORIES.map((item) => (
          <button key={item.id} type="button" className={emojiCategory === item.id ? "on" : ""} onClick={() => setEmojiCategory(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="swatches">
        <button type="button" className={`swatch ${emoji === "" ? "on" : ""}`} onClick={() => onEmoji("")}>
          Aa
        </button>
        {emojiChoices.map((item) => (
          <button key={item} type="button" className={`swatch ${emoji === item ? "on" : ""}`} onClick={() => onEmoji(item)}>
            {item}
          </button>
        ))}
      </div>
      <div className="tag-cats">
        {ICON_CATEGORIES.map((item) => (
          <button key={item.id} type="button" className={iconCategory === item.id ? "on" : ""} onClick={() => setIconCategory(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="swatches">
        {iconChoices.map((item) => (
          <button
            key={item}
            type="button"
            className={`swatch ${emoji === `icon:${item}` ? "on" : ""}`}
            onClick={() => onEmoji(`icon:${item}`)}
            aria-label={`Original ${item} avatar`}
          >
            <CharacterMark icon={item} size={18} />
          </button>
        ))}
      </div>
      {januaryUnlocks.length ? (
        <>
        <strong>Movie unlocks</strong>
        <div className="movie-avatar-grid">
          {januaryUnlocks.map((item) => {
            const locked = !seen.has(item.slug);
            const value = movieAvatarValue(item.slug);
            return (
              <button
                key={item.slug}
                type="button"
                className={`movie-avatar-cell ${emoji === value ? "on" : ""} ${locked ? "locked" : ""}`}
                disabled={locked}
                onClick={() => onEmoji(value)}
              >
                <AvatarFace emoji={value} name={item.avatarName} size={48} />
                <span>{item.avatarName}</span>
                <span className="muted">{locked ? `Watch ${unlockMovieName(item.title)}` : "Unlocked"}</span>
              </button>
            );
          })}
        </div>
        </>
      ) : null}
      <div className="swatches">
        {AVATAR_COLORS.map((item) => (
          <button
            key={item}
            type="button"
            className={`color-dot ${color === item ? "on" : ""}`}
            style={{ background: item }}
            onClick={() => onColor(item)}
            aria-label="Color"
          />
        ))}
      </div>
      {customLocked ? (
        <p className="hint">Unlocks at 50 movies</p>
      ) : (
        <>
          <label className="label">
            Photo
            <input type="file" accept="image/*" onChange={(event) => onPhoto(event.target.files?.[0] ?? null)} />
          </label>
          {photo ? (
            <button className="ghost" type="button" onClick={() => onPhoto(null)}>
              Remove photo
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

export async function compressPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not read photo");
  const scale = Math.max(size / bitmap.width, size / bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  ctx.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!blob) throw new Error("Could not read photo");
  return blob;
}
