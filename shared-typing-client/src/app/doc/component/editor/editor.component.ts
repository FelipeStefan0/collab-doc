import { Component, ElementRef, OnDestroy, AfterViewInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QuillBinding } from 'y-quill';
import { SharedTypingService } from '../../service/shared-typing.service';
import Quill from 'quill';
import QuillCursors from 'quill-cursors';

Quill.register('modules/cursors', QuillCursors);

@Component({
  selector: 'app-editor',
  standalone: true,
  imports: [CommonModule],
  providers: [SharedTypingService],
  template: `
    <div class="editor-container">
      <div #editor style="height: 400px; background: white;"></div>
    </div>
  `,
  styles: [`
    .editor-container {
      border: 1px solid #ccc;
      border-radius: 8px;
      overflow: hidden;
    }
    .ql-editor {
      caret-color: transparent; /* oculta o cursor local */
    }
  `]
})
export class EditorComponent implements AfterViewInit, OnDestroy {
  @ViewChild('editor') editorRef!: ElementRef<HTMLDivElement>;
  private binding!: QuillBinding;
  private quill!: Quill;
  private cursorsModule: any;
  private remoteCursors = new Map<number, string>();

  constructor(private ysync: SharedTypingService) {}

  ngAfterViewInit() {
    const editorElem = this.editorRef.nativeElement;

    this.quill = new Quill(editorElem, {
      theme: 'snow',
      placeholder: '📝 Digite aqui com outras pessoas em tempo real...',
      modules: {
        toolbar: [
          ['bold', 'italic', 'underline', 'strike'],
          [{ header: [1, 2, 3, false] }],
          [{ list: 'ordered' }, { list: 'bullet' }],
          ['link']
        ],
        cursors: true
      }
    });

    this.cursorsModule = this.quill.getModule('cursors');

    setTimeout(() => {
      this.binding = new QuillBinding(this.ysync.ytext, this.quill, this.ysync.awareness);

      const color = '#' + Math.floor(Math.random() * 16777215).toString(16);
      const id = Math.floor(Math.random() * 10000);
      this.ysync.awareness.setLocalStateField('user', {
        name: 'Usuário ' + id,
        color
      });

      // const updateCursor = () => {
      //   const range = this.quill.getSelection();
      //   if (range) {
      //     this.ysync.awareness.setLocalStateField('cursor', {
      //       index: range.index,
      //       length: range.length
      //     });
      //   }
      // };

      // setTimeout(() => {
      //   this.quill.on('selection-change', updateCursor);
      //   this.quill.on('text-change', updateCursor);
      // }, 0);

      this.ysync.awareness.on('change', () => {
        const states = Array.from(this.ysync.awareness.getStates().entries());

        states.forEach(([clientId, state]: [number, any]) => {
          if (!state || !state.user || !state.cursor) return;
          if (clientId === this.ysync.ydoc.clientID) return;

          const name = state.user.name || 'Anônimo';
          const color = state.user.color || '#000';

          if (!this.remoteCursors.has(clientId)) {
            const cursorId = clientId.toString();
            this.cursorsModule.createCursor(cursorId, name, color);
            this.remoteCursors.set(clientId, cursorId);
          }

          const cursorId = this.remoteCursors.get(clientId)!;
          this.cursorsModule.moveCursor(cursorId, state.cursor);
        });
      });
    }, 0);
  }

  ngOnDestroy() {
    this.binding?.destroy();
    this.ysync.client?.deactivate();
    this.ysync.ydoc?.destroy();
  }
}