import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { Category } from "@/types/category";

interface CategoriesTableProps {
  categories: Category[];
  startIndex: number;
  busyCategoryId: string | null;
  onEdit: (category: Category) => void;
  onRequestDelete: (category: Category) => void;
}

const circleButtonSx = {
  border: "1px solid",
  borderColor: "divider",
} as const;

export function CategoriesTable({
  categories,
  startIndex,
  busyCategoryId,
  onEdit,
  onRequestDelete,
}: CategoriesTableProps) {
  return (
    <TableContainer sx={{ overflowX: "auto" }}>
      <Table sx={{ minWidth: 420 }}>
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Name</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {categories.map((category, index) => {
            const isBusy = busyCategoryId === category.id;

            return (
              <TableRow key={category.id} hover>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">
                    {startIndex + index + 1}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography>{category.name}</Typography>
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
                    <Tooltip title="Rename">
                      <IconButton
                        size="small"
                        sx={circleButtonSx}
                        onClick={() => onEdit(category)}
                        disabled={isBusy}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        color="error"
                        sx={circleButtonSx}
                        onClick={() => onRequestDelete(category)}
                        disabled={isBusy}
                      >
                        <DeleteOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
