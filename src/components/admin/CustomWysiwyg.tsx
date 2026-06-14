import React, { useState } from 'react';
import Editor, { Toolbar, BtnBold, BtnItalic, BtnUnderline, BtnLink, BtnStrikeThrough, BtnNumberedList, BtnBulletList, BtnClearFormatting, HtmlButton, Separator } from 'react-simple-wysiwyg';
import EmojiPicker, { Theme } from 'emoji-picker-react';
import { Smiley } from '@phosphor-icons/react';

interface CustomWysiwygProps {
  value: string;
  onChange: (value: string) => void;
  minHeight?: string;
}

const BRAND_COLORS = [
  '#fff',
  '#ff4d00', // orange
  '#f22288', // pink
  '#594aa1', // purple
  '#14532d', // green
  '#dc2626', // red
  '#a855f7', // light purple
];

export function CustomWysiwyg({ value, onChange, minHeight = '300px' }: CustomWysiwygProps) {
  const [showEmoji, setShowEmoji] = useState(false);

  const onEmojiClick = (emojiObj: any) => {
    document.execCommand('insertText', false, emojiObj.emoji);
    setShowEmoji(false);
  };

  const LocalColorButton = ({ color }: { color: string }) => (
    <button 
      type="button" 
      onMouseDown={(e) => {
        e.preventDefault();
        document.execCommand('foreColor', false, color);
      }}
      className="w-5 h-5 rounded-full border border-white/20 mx-0.5 cursor-pointer hover:scale-110 transition-transform flex-shrink-0"
      style={{ backgroundColor: color }}
      title={`Mudar cor do texto`}
    />
  );

  return (
    <div className="relative text-white font-barlow w-full flex flex-col custom-editor-wrapper">
      <Editor 
        value={value} 
        onChange={e => onChange(e.target.value)} 
        containerProps={{ style: { minHeight, width: '100%', backgroundColor: '#000', borderColor: 'rgba(255,255,255,0.2)', color: '#fff' } }}
      >
        <Toolbar>
          <BtnBold />
          <BtnItalic />
          <BtnUnderline />
          <BtnStrikeThrough />
          <Separator />
          <BtnNumberedList />
          <BtnBulletList />
          <Separator />
          <BtnLink />
          <BtnClearFormatting />
          <Separator />
          <div className="flex flex-wrap items-center gap-1 pl-2 border-l border-white/10 shrink-0">
             {BRAND_COLORS.map(c => (
               <React.Fragment key={c}>
                 <LocalColorButton color={c} />
               </React.Fragment>
             ))}
          </div>
          <Separator />
          <button 
             type="button" 
             onMouseDown={e => { e.preventDefault(); setShowEmoji(!showEmoji); }}
             className="p-1 hover:bg-white/10 rounded ml-1 transition-colors relative"
             title="Inserir Emoji"
          >
             <Smiley size={20} weight="duotone" className="text-white" />
          </button>
          <HtmlButton />
        </Toolbar>
      </Editor>

      {showEmoji && (
        <div className="absolute top-12 right-0 z-50 shadow-2xl border border-white/10 rounded-lg overflow-hidden">
           <EmojiPicker 
              theme={Theme.DARK}
              onEmojiClick={onEmojiClick}
              lazyLoadEmojis={true}
           />
        </div>
      )}
    </div>
  );
}
