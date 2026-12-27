/*
 * wasm_bridge.h
 * Virtual screen buffer and async I/O bridge for WebAssembly
 */

#ifndef __WASM_BRIDGE_H__
#define __WASM_BRIDGE_H__

#include <stdint.h>

#define WASM_INPUT_NONE      0  /* busy / executing */
#define WASM_INPUT_COMMAND   1  /* top-level play_level() command prompt */
#define WASM_INPUT_DIRECTION 2  /* get_direction(): hjkl yubn or Esc */
#define WASM_INPUT_PACK      3  /* pack_letter(): a-z item letter or Esc */
#define WASM_INPUT_HAND      4  /* ring.c put_on_ring/remove_ring: l / r or Esc */
#define WASM_INPUT_YESNO     5  /* quit() confirmation: y / n */
#define WASM_INPUT_MORE      6  /* wait_for_ack(): Space / any key */
#define WASM_INPUT_TEXT      7  /* do_input_line(): text entry */
#define WASM_INPUT_OTHER     8  /* count / identify / options / discovered */

typedef struct {
    uint16_t ch;     /* Character code (ASCII / Unicode) */
    uint8_t color;   /* Rogue color pair index (0..14) */
    uint8_t attr;    /* Attributes (A_REVERSE, etc.) */
} RogueCell;

extern RogueCell rogue_screen[24][80];
extern int cur_row;
extern int cur_col;
extern uint8_t cur_color;
extern uint8_t cur_attr;

void wasm_screen_clear(void);
void wasm_screen_set_char(int y, int x, uint16_t ch, uint8_t color, uint8_t attr);
uint16_t wasm_screen_get_char(int y, int x);
void wasm_screen_clrtoeol(void);
void wasm_screen_refresh(void);
int wasm_getch(void);
void wasm_notify_save(void);
void wasm_notify_game_over(int score, int level, int max_level, long gold, const char *reason);
void wasm_set_waiting_command(int waiting);
void wasm_set_input_state(int state);
void wasm_set_pack_mask(unsigned short mask);
int wasm_get_input_state(void);
int wasm_get_pack_mask(void);
int wasm_get_getch_seq(void);
int wasm_get_identified_json(char *out, int out_size);
int wasm_get_revealed_pack_json(char *out, int out_size);

#endif /* __WASM_BRIDGE_H__ */
