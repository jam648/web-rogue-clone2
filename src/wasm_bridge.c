/*
 * wasm_bridge.c
 * WebAssembly Asyncify I/O and Virtual Screen Buffer Bridge
 */

#include <emscripten.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "wasm_bridge.h"
#include "display.h"
#include "rogue.h"
#include "init.h"
#include "invent.h"
#include "main.h"
#include "level.h"
#include "message.h"
#include "monster.h"
#include "object.h"
#include "play.h"
#include "save.h"
#include "score.h"
#include "trap.h"
#if defined( JAPAN )
#include "mesg_J.h"
#else
#include "mesg_E.h"
#endif

char mesg[507][256];

extern char login_name[30];
extern char *nick_name;
extern char *rest_file;
extern short party_room;
extern short halluc;
extern short blind;
extern short confused;
extern short levitate;
extern short haste_self;
extern short bear_trap;
extern boolean being_held;

RogueCell rogue_screen[24][80];
static int wasm_game_started = 0;
static int wasm_game_over = 0;
static int wasm_input_state = WASM_INPUT_NONE;
static unsigned short wasm_pack_mask = 0;
static int wasm_getch_seq = 0;
int cur_row = 0;
int cur_col = 0;
uint8_t cur_color = 0;
uint8_t cur_attr = 0;

int LINES = 24;
int COLS = 80;
void *stdscr = (void *)1;
void *curscr = (void *)1;

/* JavaScript Asynchronous and Synchronous Bridges */

EM_ASYNC_JS(int, js_async_getch, (), {
    if (Module.onAsyncGetch) {
        return await Module.onAsyncGetch();
    }
    return 0;
});

EM_JS(void, js_on_refresh, (), {
    if (Module.onRefresh) {
        Module.onRefresh();
    }
});

EM_JS(void, js_on_auto_save, (), {
    if (Module.onAutoSave) {
        Module.onAutoSave();
    }
});

EM_JS(void, js_on_game_over, (int score, int level, int max_level, long gold, const char* reason), {
    const reasonStr = UTF8ToString(reason);
    if (Module.onGameOver) {
        Module.onGameOver(score, level, max_level, gold, reasonStr);
    }
});

/* Virtual Screen Buffer Operations */

void wasm_screen_clear(void) {
    for (int y = 0; y < 24; y++) {
        for (int x = 0; x < 80; x++) {
            rogue_screen[y][x].ch = ' ';
            rogue_screen[y][x].color = 0;
            rogue_screen[y][x].attr = 0;
        }
    }
    cur_row = 0;
    cur_col = 0;
}

void wasm_screen_set_char(int y, int x, uint16_t ch, uint8_t color, uint8_t attr) {
    if (y >= 0 && y < 24 && x >= 0 && x < 80) {
        rogue_screen[y][x].ch = ch;
        rogue_screen[y][x].color = color;
        rogue_screen[y][x].attr = attr;
    }
}

uint16_t wasm_screen_get_char(int y, int x) {
    if (y >= 0 && y < 24 && x >= 0 && x < 80) {
        return rogue_screen[y][x].ch;
    }
    return ' ';
}

void wasm_screen_clrtoeol(void) {
    if (cur_row >= 0 && cur_row < 24) {
        for (int x = cur_col; x < 80; x++) {
            rogue_screen[cur_row][x].ch = ' ';
            rogue_screen[cur_row][x].color = 0;
            rogue_screen[cur_row][x].attr = 0;
        }
    }
}

void wasm_screen_refresh(void) {
    js_on_refresh();
}

int wasm_getch(void) {
    int prev_state = wasm_input_state;
    if (wasm_game_started && !wasm_game_over && wasm_input_state == WASM_INPUT_NONE) {
        wasm_input_state = WASM_INPUT_OTHER;
    }
    wasm_getch_seq++;
    if (wasm_game_started) {
        wasm_screen_refresh();
    }
    int ch = js_async_getch();
    if (prev_state == WASM_INPUT_NONE) {
        wasm_input_state = WASM_INPUT_NONE;
    }
    return ch;
}

void wasm_notify_save(void) {
    js_on_auto_save();
}

void wasm_notify_game_over(int score, int level, int max_level, long gold, const char *reason) {
    wasm_game_over = 1;
    wasm_input_state = WASM_INPUT_NONE;
    wasm_pack_mask = 0;
    js_on_game_over(score, level, max_level, gold, reason);
}

void wasm_set_input_state(int state) {
    wasm_input_state = state;
    if (state != WASM_INPUT_PACK) {
        wasm_pack_mask = 0;
    }
}

void wasm_set_waiting_command(int waiting) {
    wasm_set_input_state(waiting ? WASM_INPUT_COMMAND : WASM_INPUT_NONE);
}

void wasm_set_pack_mask(unsigned short mask) {
    wasm_pack_mask = mask;
}

EMSCRIPTEN_KEEPALIVE
int wasm_is_waiting_command(void) {
    return (wasm_game_started && !wasm_game_over && wasm_input_state == WASM_INPUT_COMMAND) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE
int wasm_get_input_state(void) {
    if (!wasm_game_started || wasm_game_over) return WASM_INPUT_NONE;
    return wasm_input_state;
}

EMSCRIPTEN_KEEPALIVE
int wasm_get_pack_mask(void) {
    if (!wasm_game_started || wasm_game_over) return 0;
    return (int)wasm_pack_mask;
}

EMSCRIPTEN_KEEPALIVE
int wasm_get_getch_seq(void) {
    return wasm_getch_seq;
}

static void append_int_array(char *out, int out_size, int *pos, const char *key, const int *vals, int count, int with_comma) {
    char tmp[32];
    int n = snprintf(tmp, sizeof(tmp), "%s\"%s\":[", with_comma ? "," : "", key);
    if (n > 0 && *pos + n < out_size - 8) {
        memcpy(out + *pos, tmp, (size_t)n);
        *pos += n;
    }
    for (int i = 0; i < count; i++) {
        n = snprintf(tmp, sizeof(tmp), "%s%d", i > 0 ? "," : "", vals[i]);
        if (n > 0 && *pos + n < out_size - 8) {
            memcpy(out + *pos, tmp, (size_t)n);
            *pos += n;
        }
    }
    if (*pos < out_size - 4) {
        out[(*pos)++] = ']';
        out[*pos] = '\0';
    }
}

/* Read-only snapshot of strictly IDENTIFIED items (zero spoilers), Amulet, and status ailments. */
EMSCRIPTEN_KEEPALIVE
int wasm_get_identified_json(char *out, int out_size) {
    if (!out || out_size < 32) return 0;
    if (!wasm_game_started || wasm_game_over) {
        strcpy(out, "{\"s\":[],\"p\":[],\"w\":[],\"r\":[],\"wp\":[],\"ar\":[],\"am\":0,\"hl\":0,\"st\":0}");
        return (int)strlen(out);
    }

    int sc[SCROLS], sc_n = 0;
    for (int i = 0; i < SCROLS; i++) {
        if (id_scrolls[i].id_status == IDENTIFIED) sc[sc_n++] = i;
    }
    int po[POTIONS], po_n = 0;
    for (int i = 0; i < POTIONS; i++) {
        if (id_potions[i].id_status == IDENTIFIED) po[po_n++] = i;
    }
    int wa[WANDS], wa_n = 0;
    for (int i = 0; i < WANDS; i++) {
        if (id_wands[i].id_status == IDENTIFIED) wa[wa_n++] = i;
    }
    int ri[RINGS], ri_n = 0;
    for (int i = 0; i < RINGS; i++) {
        if (id_rings[i].id_status == IDENTIFIED) ri[ri_n++] = i;
    }

    int wp_seen[WEAPONS] = {0}, ar_seen[ARMORS] = {0};
    int am = 0;
    for (object *obj = rogue.pack.next_object; obj; obj = obj->next_object) {
        if (obj->what_is == WEAPON && obj->which_kind < WEAPONS) {
            wp_seen[obj->which_kind] = 1;
        } else if (obj->what_is == ARMOR && obj->which_kind < ARMORS) {
            ar_seen[obj->which_kind] = 1;
        } else if (obj->what_is == AMULET) {
            am = 1;
        }
    }
    int wp[WEAPONS], wp_n = 0;
    for (int i = 0; i < WEAPONS; i++) if (wp_seen[i]) wp[wp_n++] = i;
    int ar[ARMORS], ar_n = 0;
    for (int i = 0; i < ARMORS; i++) if (ar_seen[i]) ar[ar_n++] = i;

    int pos = 0;
    out[pos++] = '{';
    out[pos] = '\0';
    append_int_array(out, out_size, &pos, "s", sc, sc_n, 0);
    append_int_array(out, out_size, &pos, "p", po, po_n, 1);
    append_int_array(out, out_size, &pos, "w", wa, wa_n, 1);
    append_int_array(out, out_size, &pos, "r", ri, ri_n, 1);
    append_int_array(out, out_size, &pos, "wp", wp, wp_n, 1);
    append_int_array(out, out_size, &pos, "ar", ar, ar_n, 1);
    int st = 0;
    if (blind > 0) st |= 1;
    if (confused > 0) st |= 2;
    if (halluc > 0) st |= 4;
    if (levitate > 0) st |= 8;
    if (haste_self > 0) st |= 16;
    if (being_held) st |= 32;
    if (bear_trap > 0) st |= 64;
    int tail = snprintf(out + pos, (size_t)(out_size - pos), ",\"am\":%d,\"hl\":%d,\"st\":%d}", am, halluc ? 1 : 0, st);
    if (tail > 0) pos += tail;
    return pos;
}

int read_mesg(char *argv_msgfile) {
    (void)argv_msgfile;
    init_embedded_mesg();
    return 0;
}

void usage(void) {
}

/* Curses Compatibility Layer */

void *initscr(void) {
    wasm_screen_clear();
    return (void *)1;
}

int endwin(void) {
    return 0;
}

int clear(void) {
    wasm_screen_clear();
    return 0;
}

int move(int y, int x) {
    cur_row = y;
    cur_col = x;
    return 0;
}

int refresh(void) {
    wasm_screen_refresh();
    return 0;
}

int wrefresh(void *win) {
    (void)win;
    wasm_screen_refresh();
    return 0;
}

int clrtoeol(void) {
    wasm_screen_clrtoeol();
    return 0;
}

int addch(const unsigned char ch) {
    return addch_rogue((chtype)ch);
}

int mvaddch(int y, int x, const unsigned char ch) {
    return mvaddch_rogue(y, x, (chtype)ch);
}

int addstr(const char *str) {
    return addstr_rogue(str);
}

int mvaddstr(int y, int x, const char *str) {
    return mvaddstr_rogue(y, x, str);
}

unsigned char mvinch(int y, int x) {
    cur_row = y;
    cur_col = x;
    return (unsigned char)(wasm_screen_get_char(y, x) & 0xFF);
}

int attrset(int a) {
    cur_color = (uint8_t)(a & 0xFF);
    return 0;
}

int attron(int a) {
    cur_attr |= (uint8_t)(a & 0xFF);
    return 0;
}

int attroff(int a) {
    cur_attr &= ~(uint8_t)(a & 0xFF);
    return 0;
}

int standout(void) {
    cur_attr |= 0x01;
    return 0;
}

int standend(void) {
    cur_attr &= ~0x01;
    return 0;
}

int raw(void) { return 0; }
int noraw(void) { return 0; }
int crmode(void) { return 0; }
int nocrmode(void) { return 0; }
int noecho(void) { return 0; }
int echo(void) { return 0; }
int nonl(void) { return 0; }
int nl(void) { return 0; }
int start_color(void) { return 0; }
int init_pair(short pair, short f, short b) { (void)pair; (void)f; (void)b; return 0; }
int assume_default_colors(int f, int b) { (void)f; (void)b; return 0; }
int getch(void) { return wasm_getch(); }

/* Exported WebAssembly APIs */

EMSCRIPTEN_KEEPALIVE
RogueCell* wasm_get_screen_buffer(void) {
    return &rogue_screen[0][0];
}

static void append_json_escaped(char *out, int out_size, int *pos, const char *s) {
    for (const unsigned char *p = (const unsigned char *)s; *p && *pos < out_size - 8; p++) {
        if (*p == '"' || *p == '\\') {
            out[(*pos)++] = '\\';
            out[(*pos)++] = (char)*p;
        } else if (*p == '\n') {
            out[(*pos)++] = '\\';
            out[(*pos)++] = 'n';
        } else if (*p == '\r') {
            out[(*pos)++] = '\\';
            out[(*pos)++] = 'r';
        } else if (*p == '\t') {
            out[(*pos)++] = '\\';
            out[(*pos)++] = 't';
        } else if (*p >= 0x20) {
            out[(*pos)++] = (char)*p;
        }
    }
    out[*pos] = '\0';
}

/* Read-only snapshot of rogue.pack as JSON for the modern clickable inventory UI. */
EMSCRIPTEN_KEEPALIVE
int wasm_get_pack_json(char *out, int out_size) {
    if (!out || out_size < 4) return 0;
    if (!wasm_game_started || wasm_game_over) {
        strcpy(out, "[]");
        return 2;
    }

    int pos = 0;
    out[pos++] = '[';
    out[pos] = '\0';

    int first = 1;
    char desc[256];
    char head[128];

    for (object *obj = rogue.pack.next_object; obj; obj = obj->next_object) {
        if (pos > out_size - 320) break;
        if (!first) {
            out[pos++] = ',';
            out[pos] = '\0';
        }
        first = 0;

        desc[0] = '\0';
        get_desc(obj, desc, 0);

        int n = snprintf(
            head, sizeof(head),
            "{\"c\":\"%c\",\"t\":%u,\"q\":%d,\"e\":%u,\"p\":%d,\"n\":\"",
            (char)obj->ichar,
            (unsigned int)obj->what_is,
            (int)obj->quantity,
            (unsigned int)obj->in_use_flags,
            obj->is_protected ? 1 : 0
        );
        if (n > 0 && pos + n < out_size - 8) {
            memcpy(out + pos, head, (size_t)n);
            pos += n;
            out[pos] = '\0';
        }
        append_json_escaped(out, out_size, &pos, desc);
        if (pos < out_size - 4) {
            out[pos++] = '"';
            out[pos++] = '}';
            out[pos] = '\0';
        }
    }

    if (pos < out_size - 2) {
        out[pos++] = ']';
        out[pos] = '\0';
    }
    return pos;
}

EMSCRIPTEN_KEEPALIVE
int wasm_save_current_game(void) {
    /* No bogus save before start, no resurrecting a finished run. */
    if (!wasm_game_started || wasm_game_over) {
	return 0;
    }
    save_into_file("/rogue.save");
    return 1;
}

EMSCRIPTEN_KEEPALIVE
int wasm_start_game(int restore, const char *name) {
    char buf[128];
    int first = 1;

    wasm_game_started = 1;
    wasm_game_over = 0;
    wasm_getch_seq = 0;

    init_embedded_mesg();
    memset(login_name, 0, sizeof(login_name));
    if (name && *name) {
        strncpy(login_name, name, sizeof(login_name) - 1);
        login_name[sizeof(login_name) - 1] = '\0';
        nick_name = login_name;
    } else {
        strcpy(login_name, "RODNEY");
        nick_name = login_name;
    }

    char *argv[] = { "rogue", NULL };
    if (restore) {
        rest_file = "/rogue.save";
    }

    int res = init(1, argv);
    if (res) {
        /* Restored game */
        first = 0;
        play_level();
    }

    for (;;) {
        clear_level();
        make_level();
        put_objects();
        put_stairs();
        add_traps();
        put_mons();
        put_player(party_room);
        print_stats(STAT_ALL);
        if (first) {
            sprintf(buf, mesg[10], nick_name);
            message(buf, 0);
            first = 0;
        }
        play_level();
        free_stuff(&level_objects);
        free_stuff(&level_monsters);
    }
    return 0;
}

/* NetHack-style post-death pack reveal: strictly disabled until wasm_game_over == 1. */
EMSCRIPTEN_KEEPALIVE
int wasm_get_revealed_pack_json(char *out, int out_size) {
    if (!out || out_size < 8) return 0;
    if (!wasm_game_over) {
        strcpy(out, "[]");
        return 2;
    }
    int pos = 0;
    out[pos++] = '[';
    out[pos] = '\0';
    int first = 1;
    char orig[256];
    char real[256];

    for (object *obj = rogue.pack.next_object; obj; obj = obj->next_object) {
        if (pos > out_size - 600) break;
        if (!first) { out[pos++] = ','; out[pos] = '\0'; }
        first = 0;

        orig[0] = '\0';
        get_desc(obj, orig, 0);

        struct id *tbl = get_id_table(obj);
        unsigned short saved_id_status = 0;
        unsigned short saved_obj_id = obj->identified;
        int was_id = 1;
        if (obj->what_is & (SCROL | POTION)) {
            was_id = (tbl && tbl[obj->which_kind].id_status == IDENTIFIED) ? 1 : 0;
        } else if (obj->what_is & (WAND | RING)) {
            was_id = (obj->identified && tbl && tbl[obj->which_kind].id_status == IDENTIFIED) ? 1 : 0;
        } else if (obj->what_is & (WEAPON | ARMOR)) {
            was_id = obj->identified ? 1 : 0;
        }

        if (tbl) {
            saved_id_status = tbl[obj->which_kind].id_status;
            tbl[obj->which_kind].id_status = IDENTIFIED;
        }
        obj->identified = 1;
        real[0] = '\0';
        get_desc(obj, real, 0);

        obj->identified = saved_obj_id;
        if (tbl) {
            tbl[obj->which_kind].id_status = saved_id_status;
        }

        int n = snprintf(out + pos, (size_t)(out_size - pos),
            "{\"c\":\"%c\",\"t\":%u,\"wasId\":%d,\"cursed\":%d,\"orig\":\"",
            (char)obj->ichar,
            (unsigned int)obj->what_is,
            was_id,
            obj->is_cursed ? 1 : 0);
        if (n > 0) pos += n;
        append_json_escaped(out, out_size, &pos, orig);
        if (pos < out_size - 16) {
            n = snprintf(out + pos, (size_t)(out_size - pos), "\",\"real\":\"");
            if (n > 0) pos += n;
            append_json_escaped(out, out_size, &pos, real);
            if (pos < out_size - 4) {
                out[pos++] = '"';
                out[pos++] = '}';
                out[pos] = '\0';
            }
        }
    }
    if (pos < out_size - 2) {
        out[pos++] = ']';
        out[pos] = '\0';
    }
    return pos;
}
